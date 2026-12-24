"""Đăng ký, đăng nhập, tài khoản của tôi."""

import io
import logging
import uuid

from django.conf import settings
from django.contrib.auth import authenticate, login, logout, update_session_auth_hash
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.core.files.storage import default_storage
from django.http import JsonResponse
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ..images import make_avatar
from ..signals import delete_after_commit
from .common import ScopedView, read_image
from .serializers import RegisterSerializer, avatar_url

log = logging.getLogger("feed")


def user_json(user):
    return {"user": {"username": user.username, "avatar": avatar_url(user)} if user.is_authenticated else None}


@ensure_csrf_cookie
def me(request):
    return JsonResponse(user_json(request.user))


@method_decorator(csrf_protect, name="dispatch")
class AuthView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "auth"


class LoginView(AuthView):
    def post(self, request):
        username, password = request.data.get("username"), request.data.get("password")
        if not isinstance(username, str) or not isinstance(password, str):
            raise ValidationError({"detail": "Thiếu tên đăng nhập hoặc mật khẩu."})
        user = authenticate(request, username=username.strip().lower(), password=password)
        if user is None:
            log.warning("login_failed")
            raise ValidationError({"detail": "Sai tên đăng nhập hoặc mật khẩu. Bạn thử lại nhé."})
        login(request, user)
        log.info("login user=%s", user.pk)
        return Response(user_json(user))


class RegisterView(AuthView):
    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        login(request, user, backend=settings.AUTHENTICATION_BACKENDS[0])
        log.info("register user=%s", user.pk)
        return Response(user_json(user), status=201)


class LogoutView(APIView):
    def post(self, request):
        logout(request)
        return Response(status=204)


class PasswordView(ScopedView):
    throttle_scopes = {"POST": "auth"}

    def post(self, request):
        old, new = request.data.get("old"), request.data.get("new")
        if not isinstance(old, str) or not request.user.check_password(old):
            raise ValidationError({"old": ["Mật khẩu hiện tại chưa đúng."]})
        if not isinstance(new, str) or len(new) > 128:
            raise ValidationError({"new": ["Mật khẩu mới không hợp lệ."]})
        try:
            validate_password(new, request.user)
        except DjangoValidationError as error:
            raise ValidationError({"new": error.messages})
        request.user.set_password(new)
        request.user.save(update_fields=["password"])
        # Giữ máy này đăng nhập; mọi máy khác bị đăng xuất vì mật khẩu đã đổi
        update_session_auth_hash(request, request.user)
        log.info("password_changed user=%s", request.user.pk)
        return Response(status=204)


class MyAvatarView(ScopedView):
    throttle_scopes = {"PUT": "upload"}

    def put(self, request):
        _, data = read_image(request, make_avatar)
        return self.change(request, default_storage.save(f"avatars/{uuid.uuid4().hex}.jpg", io.BytesIO(data)))

    def delete(self, request):
        return self.change(request, "")

    def change(self, request, key):
        old, request.user.avatar_key = request.user.avatar_key, key
        request.user.save(update_fields=["avatar_key"])
        delete_after_commit(old)
        return Response(user_json(request.user))
