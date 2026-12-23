from django.contrib import admin
from django.urls import path

from feed import views

admin.site.site_header = admin.site.site_title = "aglow"
admin.site.index_title = "Quản trị"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health", views.health),
    path("api/me", views.me),
    path("api/auth/login", views.LoginView.as_view()),
    path("api/auth/register", views.RegisterView.as_view()),
    path("api/auth/logout", views.LogoutView.as_view()),
    path("api/posts", views.PostListView.as_view()),
    path("api/posts/<uuid:pk>", views.PostDetailView.as_view()),
    path("api/posts/<uuid:pk>/like", views.LikeView.as_view()),
    path("api/posts/<uuid:pk>/image", views.PostImageView.as_view()),
]
