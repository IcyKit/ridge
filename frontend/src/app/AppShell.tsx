import React from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Backpack,
  BarChart3,
  BookOpen,
  CalendarDays,
  ChevronDown,
  Dumbbell,
  HeartPulse,
  LayoutDashboard,
  Mountain,
  Plus,
  Settings,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '@/app/auth';
import { Badge } from '@/components/ui/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import { Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { useLocalDrafts } from '@/features/workouts/useWorkouts';
import { useOnline } from '@/shared/lib/offline';
import { RidgeLogo } from '@/shared/ui/RidgeLogo';
import { ThemeModeMenu } from '@/shared/ui/ThemeModeMenu';

function resolvePageTitle(pathname: string): string {
  if (pathname === '/') return 'Обзор';
  if (pathname.startsWith('/workouts/new')) return 'Новая тренировка';
  if (pathname.startsWith('/climbing/new')) return 'Скалолазание';
  if (pathname.endsWith('/edit')) return 'Редактирование тренировки';
  if (pathname.startsWith('/workouts/')) return 'Детали тренировки';
  if (pathname.startsWith('/history')) return 'История тренировок';
  if (pathname.startsWith('/exercises')) return 'Каталог упражнений';
  if (pathname.startsWith('/recovery')) return 'Восстановление и тело';
  if (pathname.startsWith('/analytics')) return 'Аналитика и прогресс';
  if (pathname.startsWith('/settings')) return 'Настройки и экспорт';
  return 'RIDGE';
}

export const AppShell: React.FC = () => {
  return (
    <SidebarProvider>
      <AppShellContent />
    </SidebarProvider>
  );
};

function AppShellContent() {
  const { isMobile, setOpenMobile } = useSidebar();
  const { session } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const online = useOnline();
  const localDraftsQuery = useLocalDrafts();
  const dirtyCount = (localDraftsQuery.data ?? []).filter((d) => d.dirty).length;
  const offlineReadOnly = Boolean(session && !session.csrfToken);

  const closeMobileSidebar = () => {
    if (isMobile) setOpenMobile(false);
  };

  const journalNav = [
    { to: '/', label: 'Обзор', icon: LayoutDashboard, end: true },
    {
      to: '/workouts/new',
      label: 'Тренировка',
      icon: Dumbbell,
      end: false,
      badge: dirtyCount > 0 ? String(dirtyCount) : undefined,
    },
    { to: '/climbing/new', label: 'Скалолазание', icon: Mountain, end: false },
    { to: '/history', label: 'Журнал', icon: CalendarDays, end: false },
  ];

  const analysisNav = [
    { to: '/exercises', label: 'Упражнения', icon: BookOpen, end: false },
    { to: '/recovery', label: 'Восстановление', icon: HeartPulse, end: false },
    { to: '/analytics', label: 'Аналитика', icon: BarChart3, end: false },
    { to: '/settings', label: 'Настройки', icon: Settings, end: false },
  ];

  return (
    <>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center p-2 group-data-[collapsible=icon]:p-0">
          <Link to="/" onClick={closeMobileSidebar} className="flex w-full items-center justify-center rounded-md py-1">
            <RidgeLogo />
          </Link>
        </SidebarHeader>
        <Separator />
        <SidebarContent>
          <SidebarGroup>
            <SidebarGroupLabel>Журнал тренировок</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {journalNav.map((item) => {
                  const Icon = item.icon;
                  const active = item.end
                    ? location.pathname === item.to
                    : location.pathname.startsWith(item.to);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.label} className="min-h-10">
                        <NavLink to={item.to} end={item.end} onClick={closeMobileSidebar}>
                          <Icon className="size-4" />
                          <span className="flex-1">{item.label}</span>
                          {item.badge && (
                            <Badge variant="secondary" className="ml-auto text-xs">
                              {item.badge}
                            </Badge>
                          )}
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>

          <SidebarGroup>
            <SidebarGroupLabel>База и анализ</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {analysisNav.map((item) => {
                  const Icon = item.icon;
                  const active = location.pathname.startsWith(item.to);
                  return (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton asChild isActive={active} tooltip={item.label} className="min-h-10">
                        <NavLink to={item.to} onClick={closeMobileSidebar}>
                          <Icon className="size-4" />
                          <span>{item.label}</span>
                        </NavLink>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </SidebarContent>

        <SidebarFooter className="p-3 group-data-[collapsible=icon]:hidden">
          <div className="px-2 py-2 rounded-md border bg-card text-xs space-y-0.5">
            <div className="font-medium text-foreground truncate">
              {session?.user.displayName || 'Атлет'}
            </div>
            <div className="text-muted-foreground truncate">{session?.user.email}</div>
          </div>
        </SidebarFooter>
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-2 border-b bg-background px-4 max-sm:px-[12px]">
          <div className="flex items-center gap-2 min-w-0">
            <SidebarTrigger aria-label="Переключить боковое меню" className="size-[44px]" />
            <Breadcrumb className="min-w-0">
              <BreadcrumbList className="flex-nowrap">
                <BreadcrumbItem className="hidden sm:inline-flex">
                  <Link to="/" className="text-muted-foreground hover:text-foreground text-sm">
                    RIDGE
                  </Link>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden sm:inline-flex" />
                <BreadcrumbItem className="min-w-0">
                  <BreadcrumbPage className="truncate font-medium">
                    {resolvePageTitle(location.pathname)}
                  </BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(!online || offlineReadOnly) && (
              <Badge
                variant="outline"
                title="Офлайн-режим: черновики сохраняются локально"
                className="gap-1.5 h-9 px-2.5"
              >
                <WifiOff className="size-3.5" />
                <span className="hidden sm:inline">Офлайн</span>
              </Badge>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button size="sm" className="min-h-[44px] gap-1.5">
                  <Plus className="size-4" />
                  <span className="sr-only sm:not-sr-only">Новая запись</span>
                  <ChevronDown className="size-3.5 opacity-70" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => navigate('/workouts/new?type=strength')}>
                  <Dumbbell className="size-4 mr-2" />
                  Силовая
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/climbing/new')}>
                  <Mountain className="size-4 mr-2" />
                  Скалолазание
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/workouts/new?type=cardio')}>
                  <Activity className="size-4 mr-2" />
                  Кардио
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/workouts/new?type=hiking')}>
                  <Backpack className="size-4 mr-2" />
                  Хайкинг
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <ThemeModeMenu />
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-7xl w-full mx-auto space-y-6 max-sm:px-[16px] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
          <Outlet />
        </main>
      </SidebarInset>
    </>
  );
}
