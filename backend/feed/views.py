import io
import logging

from django.conf import settings
from django.contrib.auth import authenticate, login, logout
from django.core.files.storage import default_storage
from django.db import connection
from django.db.models import Count, Exists, OuterRef
from django.http import FileResponse, Http404, JsonResponse
from django.shortcuts import get_object_or_404
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.pagination import CursorPagination
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from .images import BadImage, make_feed_image
from .models import Like, Post
from .serializers import PostSerializer, RegisterSerializer

log = logging.getLogger("feed")


def health(request):
    """Cho hệ thống giám sát gọi: 200 nghĩa là app sống và nói chuyện được với database."""
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
    except Exception:
        log.exception("health: không kết nối được database")
        return JsonResponse({"status": "error", "database": "down"}, status=503)
    return JsonResponse({"status": "ok"})


def user_json(user):
    return {"user": {"username": user.username} if user.is_authenticated else None}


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


def posts_for(user):
    return Post.objects.select_related("author").annotate(
        like_count=Count("likes"), liked=Exists(Like.objects.filter(post=OuterRef("pk"), user=user))
    )


class FeedPagination(CursorPagination):
    page_size = 10
    ordering = ("-created_at", "-id")  # thêm id để các ảnh trùng giờ luôn có thứ tự cố định


class PostListView(APIView):
    throttle_scope = "upload"

    def get_throttles(self):
        return [ScopedRateThrottle()] if self.request.method == "POST" else []

    def get(self, request):
        paginator = FeedPagination()
        page = paginator.paginate_queryset(posts_for(request.user), request, view=self)
        data = PostSerializer(page, many=True, context={"request": request}).data
        next_link = paginator.get_next_link()
        # Chỉ trả phần sau dấu ?, vì API đứng sau proxy nên tên miền trong link có thể sai
        return Response({"posts": data, "next": next_link and next_link.split("?", 1)[1]})

    def post(self, request):
        file = request.FILES.get("image")
        caption = str(request.data.get("caption", "")).replace("\x00", "").strip()
        if file is None:
            raise ValidationError({"detail": "Bạn chưa chọn ảnh."})
        if file.size > settings.MAX_UPLOAD_BYTES:
            raise ValidationError({"detail": "Ảnh nặng quá 15 MB. Bạn chọn ảnh nhẹ hơn nhé."})
        if len(caption) > 200:
            raise ValidationError({"detail": "Chú thích dài quá 200 ký tự."})
        try:
            extension, feed_image, width, height = make_feed_image(file)
        except BadImage as error:
            raise ValidationError({"detail": str(error)})

        post = Post(author=request.user, caption=caption, width=width, height=height)
        file.seek(0)
        saved = []
        try:
            post.original_key = default_storage.save(f"originals/{post.id}.{extension}", file)
            saved.append(post.original_key)
            post.feed_key = default_storage.save(f"feed/{post.id}.jpg", io.BytesIO(feed_image))
            saved.append(post.feed_key)
            post.save()
        except Exception:
            for key in saved:
                default_storage.delete(key)
            raise
        log.info("upload user=%s post=%s bytes=%s", request.user.pk, post.id, file.size)
        post = posts_for(request.user).get(pk=post.pk)
        return Response(PostSerializer(post, context={"request": request}).data, status=201)


class PostDetailView(APIView):
    def delete(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        if post.author_id != request.user.id:
            raise PermissionDenied("Bạn chỉ xóa được ảnh của mình.")
        post.delete()
        log.info("delete user=%s post=%s", request.user.pk, pk)
        return Response(status=204)


class LikeView(APIView):
    def put(self, request, pk):
        Like.objects.get_or_create(post=get_object_or_404(Post, pk=pk), user=request.user)
        return self.result(request, pk)

    def delete(self, request, pk):
        Like.objects.filter(post=get_object_or_404(Post, pk=pk), user=request.user).delete()
        return self.result(request, pk)

    def result(self, request, pk):
        post = get_object_or_404(posts_for(request.user), pk=pk)
        return Response({"like_count": post.like_count, "liked": post.liked})


class PostImageView(APIView):
    """Chỉ người đã đăng nhập xem được ảnh. Ảnh gốc (còn GPS) không có đường dẫn nào để tải."""

    def get(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        try:
            file = default_storage.open(post.feed_key)
        except FileNotFoundError:
            log.error("missing_image post=%s", pk)
            raise Http404
        response = FileResponse(file, content_type="image/jpeg")
        response["Cache-Control"] = "private, max-age=86400"
        return response
