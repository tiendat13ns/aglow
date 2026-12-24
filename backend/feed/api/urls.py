from django.urls import path

from . import account, comments, health, posts, users

urlpatterns = [
    path("health", health.health),
    path("me", account.me),
    path("me/avatar", account.MyAvatarView.as_view()),
    path("me/password", account.PasswordView.as_view()),
    path("auth/login", account.LoginView.as_view()),
    path("auth/register", account.RegisterView.as_view()),
    path("auth/logout", account.LogoutView.as_view()),
    path("posts", posts.PostListView.as_view()),
    path("posts/<uuid:pk>", posts.PostDetailView.as_view()),
    path("posts/<uuid:pk>/like", posts.LikeView.as_view()),
    path("posts/<uuid:pk>/image", posts.PostImageView.as_view()),
    path("posts/<uuid:pk>/comments", comments.CommentListView.as_view()),
    path("comments/<int:pk>", comments.CommentDetailView.as_view()),
    path("places", posts.PlaceListView.as_view()),
    path("users", users.UserListView.as_view()),
    path("users/<str:username>", users.UserDetailView.as_view()),
    path("users/<str:username>/avatar", users.AvatarView.as_view()),
    path("users/<str:username>/follow", users.FollowView.as_view()),
    path("users/<str:username>/followers", users.FollowerListView.as_view()),
    path("users/<str:username>/following", users.FollowingListView.as_view()),
]
