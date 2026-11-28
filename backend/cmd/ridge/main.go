package main

import (
	"bufio"
	"context"
	"errors"
	"flag"
	"fmt"
	"io"
	"log/slog"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"ridge/internal/application"
	"ridge/internal/auth"
	"ridge/internal/exercises"
	"ridge/internal/fixtures"
	"ridge/internal/platform"
	"ridge/internal/platform/store"
	"ridge/internal/users"

	"github.com/jackc/pgx/v5/pgxpool"
	"golang.org/x/term"
)

func main() {
	slog.SetDefault(slog.New(slog.NewJSONHandler(os.Stderr, nil)))
	if err := run(); err != nil {
		slog.Error("ridge command failed", "reason", err.Error())
		os.Exit(1)
	}
}

func run() error {
	args := os.Args[1:]
	action := "serve"
	if len(args) > 0 {
		action, args = args[0], args[1:]
	}
	if action == "healthcheck" {
		endpoint := platform.Env("RIDGE_HEALTH_URL", "http://127.0.0.1:8081/readyz")
		response, err := (&http.Client{Timeout: 3 * time.Second}).Get(endpoint)
		if err != nil {
			return errors.New("health request failed")
		}
		defer response.Body.Close()
		if response.StatusCode != 200 {
			return errors.New("service is unavailable")
		}
		return nil
	}
	databaseURL := os.Getenv("DATABASE_URL")
	if databaseURL == "" {
		return errors.New("DATABASE_URL is required")
	}
	ctx, cancel := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
	defer cancel()
	pool, err := platform.OpenPool(ctx, databaseURL)
	if err != nil {
		return errors.New("invalid PostgreSQL connection configuration")
	}
	defer pool.Close()

	switch action {
	case "serve":
		return serve(ctx, pool)
	case "migrate-up", "migrate-down":
		if err := platform.Migrate(ctx, pool, action == "migrate-down", os.Stdout); err != nil {
			return fmt.Errorf("migration failed: %w", err)
		}
		return nil
	case "historical-fixture":
		if os.Getenv("RIDGE_ENV") == "production" {
			return errors.New("the historical fixture is disabled in production")
		}
		flags := flag.NewFlagSet("historical-fixture", flag.ContinueOnError)
		emailFlag := flags.String("email", "", "development account email")
		if err := flags.Parse(args); err != nil {
			return err
		}
		email, err := users.Email(*emailFlag)
		if err != nil {
			return errors.New("valid --email is required")
		}
		row, err := store.New(pool).FindUserByEmail(ctx, email)
		if err != nil {
			return errors.New("development account was not found")
		}
		item, err := fixtures.Historical(ctx, pool, row.ID.Bytes)
		if err != nil {
			return err
		}
		fmt.Fprintln(os.Stdout, "Historical fixture available.", item.ID)
		return nil
	case "seed":
		return exercises.Seed(ctx, pool)
	case "create-user":
		return createUser(ctx, store.New(pool), args)
	default:
		return errors.New("expected serve, migrate-up, migrate-down, seed, historical-fixture, create-user, or healthcheck")
	}
}

func createUser(ctx context.Context, db *store.Queries, args []string) error {
	options := flag.NewFlagSet("create-user", flag.ContinueOnError)
	emailInput := options.String("email", "", "account email")
	name := options.String("name", "", "display name")
	zone := options.String("timezone", "UTC", "IANA timezone")
	if err := options.Parse(args); err != nil {
		return err
	}
	email, err := users.Email(*emailInput)
	if err != nil {
		return errors.New("valid --email is required")
	}
	*name = strings.TrimSpace(*name)
	if err := users.Validate(*name, *zone); err != nil {
		return errors.New("valid --name and --timezone are required")
	}
	password, err := readPassword()
	if err != nil {
		return err
	}
	hash, err := auth.Hash(password)
	if err != nil {
		return err
	}
	id, err := db.CreateUser(ctx, store.CreateUserParams{Email: email, PasswordHash: hash, DisplayName: *name, Timezone: *zone})
	if err != nil {
		return errors.New("account creation failed; check database connectivity and email uniqueness")
	}
	fmt.Fprintln(os.Stdout, "Account created.", id)
	return nil
}

func readPassword() (string, error) {
	if term.IsTerminal(int(os.Stdin.Fd())) {
		fmt.Fprint(os.Stderr, "Password: ")
		password, err := term.ReadPassword(int(os.Stdin.Fd()))
		fmt.Fprintln(os.Stderr)
		return string(password), err
	}
	reader := bufio.NewReader(io.LimitReader(os.Stdin, 1026))
	password, err := reader.ReadString('\n')
	if err != nil && !errors.Is(err, io.EOF) {
		return "", err
	}
	return strings.TrimSuffix(strings.TrimSuffix(password, "\n"), "\r"), nil
}

func serve(ctx context.Context, pool *pgxpool.Pool) error {
	environment := platform.Env("RIDGE_ENV", "development")
	if !platform.OneOf(environment, "production", "development") {
		return errors.New("RIDGE_ENV must be production or development")
	}
	secure := environment == "production"
	origin := platform.Env("RIDGE_ORIGIN", "http://127.0.0.1:5180")
	parsed, err := url.Parse(origin)
	if err != nil || parsed.User != nil || parsed.Hostname() == "" || parsed.Path != "" || parsed.Fragment != "" || parsed.RawQuery != "" ||
		(!platform.OneOf(parsed.Scheme, "http", "https")) || (secure && parsed.Scheme != "https") {
		return errors.New("RIDGE_ORIGIN must be the browser origin; HTTPS is required in production")
	}
	var proxy *net.IPNet
	if value := os.Getenv("RIDGE_TRUSTED_PROXY"); value != "" {
		_, proxy, err = net.ParseCIDR(value)
		if err != nil {
			return errors.New("RIDGE_TRUSTED_PROXY must be an IP network")
		}
	}
	address := platform.Env("RIDGE_ADDR", "127.0.0.1:8081")
	server := &http.Server{
		Addr: address, Handler: application.Handler(pool, origin, secure, proxy),
		ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 15 * time.Second,
		WriteTimeout: 30 * time.Second, IdleTimeout: 60 * time.Second, MaxHeaderBytes: 32 << 10,
	}
	done := make(chan error, 1)
	go func() { done <- server.ListenAndServe() }()
	slog.Info("RIDGE listening", "address", address, "secure_cookies", secure)
	go cleanupSessions(ctx, store.New(pool))
	select {
	case err := <-done:
		if errors.Is(err, http.ErrServerClosed) {
			return nil
		}
		return err
	case <-ctx.Done():
		shutdown, cancel := context.WithTimeout(context.Background(), 15*time.Second)
		defer cancel()
		return server.Shutdown(shutdown)
	}
}

func cleanupSessions(ctx context.Context, db *store.Queries) {
	ticker := time.NewTicker(time.Hour)
	defer ticker.Stop()
	for {
		if err := db.PurgeExpiredSessions(ctx); err != nil && ctx.Err() == nil {
			slog.Warn("session cleanup failed")
		}
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
		}
	}
}
