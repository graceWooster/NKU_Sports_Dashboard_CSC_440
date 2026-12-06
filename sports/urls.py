
from django.urls import path
from . import views

urlpatterns = [
    path('players/', views.players_list, name='players_list'),
    path('team-stats/', views.team_stats, name='team_stats'),
    path('schedule/', views.schedule, name='schedule'),
    path('workbook-status/', views.workbook_status, name='workbook_status'),
    path('admin/session/', views.admin_session, name='admin_session'),
    path('admin/login/', views.admin_login, name='admin_login'),
    path('admin/logout/', views.admin_logout, name='admin_logout'),
    path('admin/scrape/', views.scrape_all, name='scrape_all'),
    path('admin/scrape-schedules/', views.scrape_schedules, name='scrape_schedules'),
]
