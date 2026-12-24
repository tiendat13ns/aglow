"""Ảnh, lượt thích, địa điểm."""

import io
import logging

from django.core.files.storage import default_storage
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from ..images import make_feed_image
from ..models import Like, Post
from .common import ScopedView, page_of, posts_for, read_image, send_image
from .serializers import PostInputSerializer, PostSerializer

log = logging.getLogger("feed")


class PostListView(ScopedView):
    """GET ?author=tên, ?place=địa điểm, ?following=1: lọc danh sách ảnh."""

    throttle_scopes = {"POST": "upload"}

    def get(self, request):
        posts, query = posts_for(request.user), request.query_params
        if "author" in query:
            posts = posts.filter(author__username=query["author"])
        if "place" in query:
            posts = posts.filter(location=query["place"])
        if "following" in query:
            posts = posts.filter(author__follower_links__follower=request.user)
        return page_of(self, request, posts, PostSerializer, "posts")

    def post(self, request):
        fields = PostInputSerializer(data=request.data)
        fields.is_valid(raise_exception=True)
        file, (extension, feed_image, width, height) = read_image(request, make_feed_image)
        post = Post(author=request.user, width=width, height=height, **fields.validated_data)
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
    def mine(self, request, pk, message):
        post = get_object_or_404(posts_for(request.user), pk=pk)
        if post.author_id != request.user.id:
            raise PermissionDenied(message)
        return post

    def patch(self, request, pk):
        post = self.mine(request, pk, "Bạn chỉ sửa được ảnh của mình.")
        fields = PostInputSerializer(post, data=request.data, partial=True)
        fields.is_valid(raise_exception=True)
        fields.save()
        return Response(PostSerializer(post, context={"request": request}).data)

    def delete(self, request, pk):
        self.mine(request, pk, "Bạn chỉ xóa được ảnh của mình.").delete()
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
        return send_image(get_object_or_404(Post, pk=pk).feed_key)


class PlaceListView(APIView):
    """Những địa điểm nhóm đã dùng, nơi dùng nhiều đứng trước."""

    def get(self, request):
        rows = Post.objects.exclude(location="").values("location").annotate(n=Count("pk")).order_by("-n", "location")
        return Response({"places": [row["location"] for row in rows[:200]]})
