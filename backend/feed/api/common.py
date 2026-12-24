"""Phần dùng chung của API: câu truy vấn, phân trang, giới hạn số lần gọi, nhận và trả ảnh."""

import logging

from django.conf import settings
from django.core.files.storage import default_storage
from django.db.models import Count, Exists, IntegerField, OuterRef, Subquery
from django.db.models.functions import Coalesce
from django.http import FileResponse, Http404, HttpResponseRedirect
from rest_framework.exceptions import ValidationError
from rest_framework.pagination import CursorPagination
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView

from ..images import BadImage
from ..models import Comment, Follow, Like, Post, User

log = logging.getLogger("feed")


def count_of(model, field):
    """Đếm bằng truy vấn con. Gộp nhiều Count trong một câu sẽ nhân chéo số dòng, vừa sai vừa chậm."""
    rows = model.objects.filter(**{field: OuterRef("pk")}).order_by().values(field).annotate(n=Count("pk")).values("n")
    return Coalesce(Subquery(rows, output_field=IntegerField()), 0)


def posts_for(user):
    return Post.objects.select_related("author").annotate(
        like_count=count_of(Like, "post"),
        comment_count=count_of(Comment, "post"),
        liked=Exists(Like.objects.filter(post=OuterRef("pk"), user=user)),
    )


def users_for(user):
    return User.objects.filter(is_active=True).annotate(
        post_count=count_of(Post, "author"),
        follower_count=count_of(Follow, "followed"),
        following_count=count_of(Follow, "follower"),
        followed=Exists(Follow.objects.filter(follower=user, followed=OuterRef("pk"))),
        follows_me=Exists(Follow.objects.filter(follower=OuterRef("pk"), followed=user)),
    )


class NewestFirst(CursorPagination):
    page_size = 10
    ordering = ("-created_at", "-id")  # thêm id để các dòng trùng giờ luôn có thứ tự cố định


def page_of(view, request, queryset, serializer, name, size=10):
    paginator = NewestFirst()
    paginator.page_size = size
    page = paginator.paginate_queryset(queryset, request, view=view)
    next_link = paginator.get_next_link()
    # Chỉ trả phần sau dấu ?, vì API đứng sau proxy nên tên miền trong link có thể sai
    return Response({
        name: serializer(page, many=True, context={"request": request}).data,
        "next": next_link and next_link.split("?", 1)[1],
    })  # fmt: skip


class ScopedView(APIView):
    """Giới hạn số lần gọi theo từng phương thức, ví dụ {"POST": "upload"}."""

    throttle_scopes = {}

    def get_throttles(self):
        self.throttle_scope = self.throttle_scopes.get(self.request.method)
        return [ScopedRateThrottle()] if self.throttle_scope else []


def read_image(request, make):
    """Lấy ảnh người dùng gửi lên, trả về (file gốc, kết quả đã xử lý)."""
    file = request.FILES.get("image")
    if file is None:
        raise ValidationError({"detail": "Bạn chưa chọn ảnh."})
    if file.size > settings.MAX_UPLOAD_BYTES:
        raise ValidationError({"detail": "Ảnh nặng quá 15 MB. Bạn chọn ảnh nhẹ hơn nhé."})
    try:
        return file, make(file)
    except BadImage as error:
        raise ValidationError({"detail": str(error)})


def send_image(key):
    """Gọi sau khi đã kiểm tra đăng nhập. S3: chuyển sang link tạm. Trên máy: trả thẳng file."""
    if settings.S3_BUCKET:
        response = HttpResponseRedirect(default_storage.url(key))
        # Ngắn hơn hạn 10 phút của link, để trình duyệt không dùng lại link đã chết
        response["Cache-Control"] = "private, max-age=300"
        return response
    try:
        file = default_storage.open(key)
    except FileNotFoundError:
        log.error("missing_image key=%s", key)
        raise Http404
    response = FileResponse(file, content_type="image/jpeg")
    response["Cache-Control"] = "private, max-age=86400"
    return response
