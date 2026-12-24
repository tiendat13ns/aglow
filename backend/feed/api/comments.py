"""Bình luận dưới ảnh."""

import logging

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import Comment, Post
from .common import ScopedView, page_of
from .serializers import CommentSerializer

log = logging.getLogger("feed")


class CommentListView(ScopedView):
    throttle_scopes = {"POST": "comment"}

    def get(self, request, pk):
        comments = get_object_or_404(Post, pk=pk).comments.select_related("author", "post")
        return page_of(self, request, comments, CommentSerializer, "comments", size=20)

    def post(self, request, pk):
        post = get_object_or_404(Post, pk=pk)
        serializer = CommentSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        serializer.save(post=post, author=request.user)
        log.info("comment user=%s post=%s", request.user.pk, pk)
        return Response(serializer.data, status=201)


class CommentDetailView(APIView):
    def delete(self, request, pk):
        comment = get_object_or_404(Comment.objects.select_related("post"), pk=pk)
        # Chủ ảnh cũng dọn được bình luận dưới ảnh của mình
        if request.user.id not in (comment.author_id, comment.post.author_id):
            raise PermissionDenied("Bạn không xóa được bình luận này.")
        comment.delete()
        return Response(status=204)
