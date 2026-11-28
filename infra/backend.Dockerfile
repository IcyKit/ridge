FROM golang:1.26.11-alpine AS build
WORKDIR /src
COPY backend/go.mod backend/go.sum ./
RUN go mod download
COPY backend/ .
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /ridge ./cmd/ridge

FROM alpine:3.22
RUN apk add --no-cache ca-certificates tzdata && adduser -D -H ridge
COPY --from=build /ridge /ridge
USER ridge
EXPOSE 8081
ENTRYPOINT ["/ridge"]
CMD ["serve"]
