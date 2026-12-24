"""Trang cá nhân và theo dõi."""

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import Follow, User
from .common import send_image, users_for
from .serializers import UserSerializer


class UserListView(APIView):
    def list_for(self, request, users):
        # Nhóm bạn được mời nên danh sách ngắn, 200 là chặn trên cho chắc
        users = users.order_by("username")[:200]
        return Response({"users": UserSerializer(users, many=True).data})

    def get(self, request):
        return self.list_for(request, users_for(request.user))


class FollowerListView(UserListView):
    def get(self, request, username):
        person = get_object_or_404(User, username=username, is_active=True)
        return self.list_for(request, users_for(request.user).filter(following_links__followed=person))


class FollowingListView(UserListView):
    def get(self, request, username):
        person = get_object_or_404(User, username=username, is_active=True)
        return self.list_for(request, users_for(request.user).filter(follower_links__follower=person))


class UserDetailView(APIView):
    def get(self, request, username):
        return Response(UserSerializer(get_object_or_404(users_for(request.user), username=username)).data)


class FollowView(APIView):
    def person(self, request, username):
        person = get_object_or_404(User, username=username, is_active=True)
        if person == request.user:
            raise ValidationError({"detail": "Bạn không tự theo dõi mình được."})
        return person

    def put(self, request, username):
        Follow.objects.get_or_create(follower=request.user, followed=self.person(request, username))
        return UserDetailView().get(request, username)

    def delete(self, request, username):
        Follow.objects.filter(follower=request.user, followed=self.person(request, username)).delete()
        return UserDetailView().get(request, username)


class AvatarView(APIView):
    def get(self, request, username):
        person = get_object_or_404(User.objects.exclude(avatar_key=""), username=username)
        return send_image(person.avatar_key)
