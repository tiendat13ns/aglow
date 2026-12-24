from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers

from ..models import Comment, InviteCode, Post, User


class RegisterSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)
    username = serializers.CharField(max_length=30)
    password = serializers.CharField(max_length=128, trim_whitespace=False)
    tracking_consent = serializers.BooleanField(default=False)

    @transaction.atomic
    def create(self, data):
        # Khóa dòng mã mời: hai người bấm cùng lúc thì chỉ một người dùng được.
        # Kiểm tra mã trước, để người không có mã không dò được tên nào đã tồn tại.
        invite = (
            InviteCode.objects.select_for_update()
            .filter(code=InviteCode.normalize(data["code"]), used_at__isnull=True)
            .first()
        )
        if invite is None:
            raise serializers.ValidationError({"code": ["Mã mời không đúng hoặc đã được dùng."]})

        user = User(username=data["username"], tracking_consent=data["tracking_consent"])
        errors = {}
        try:
            User._meta.get_field("username").clean(user.username, user)
        except DjangoValidationError as error:
            errors["username"] = error.messages
        try:
            validate_password(data["password"], user)
        except DjangoValidationError as error:
            errors["password"] = error.messages
        if errors:
            raise serializers.ValidationError(errors)

        user.set_password(data["password"])
        try:
            with transaction.atomic():
                user.save()
        except IntegrityError:
            message = User._meta.get_field("username").error_messages["unique"]
            raise serializers.ValidationError({"username": [message]})
        invite.used_by, invite.used_at = user, timezone.now()
        invite.save()
        return user


def avatar_url(user):
    # ?v= đổi theo từng ảnh, nên thay ảnh đại diện là trình duyệt tải ảnh mới ngay
    return f"/api/users/{user.username}/avatar?v={user.avatar_key[-12:-4]}" if user.avatar_key else None


class OneLineField(serializers.CharField):
    """Chữ người dùng gõ vào một ô: gộp khoảng trắng và xuống dòng thừa."""

    def to_internal_value(self, data):
        return super().to_internal_value(" ".join(data.split()) if isinstance(data, str) else data)


class PostInputSerializer(serializers.ModelSerializer):
    location = OneLineField(max_length=100, allow_blank=True, required=False, label="Địa điểm")

    class Meta:
        model = Post
        fields = ["caption", "location"]


class PostSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username")
    author_avatar = serializers.SerializerMethodField()
    image_url = serializers.SerializerMethodField()
    like_count = serializers.IntegerField()
    comment_count = serializers.IntegerField()
    liked = serializers.BooleanField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = [
            "id", "author", "author_avatar", "caption", "location", "image_url", "width", "height",
            "created_at", "like_count", "comment_count", "liked", "mine",
        ]  # fmt: skip

    def get_author_avatar(self, post):
        return avatar_url(post.author)

    def get_image_url(self, post):
        # Lên AWS chỗ này đổi thành đường dẫn CloudFront, giao diện không phải sửa.
        return f"/api/posts/{post.id}/image"

    def get_mine(self, post):
        return post.author_id == self.context["request"].user.id


class CommentSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username", read_only=True)
    author_avatar = serializers.SerializerMethodField()
    can_delete = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ["id", "author", "author_avatar", "text", "created_at", "can_delete"]

    def get_author_avatar(self, comment):
        return avatar_url(comment.author)

    def get_can_delete(self, comment):
        return self.context["request"].user.id in (comment.author_id, comment.post.author_id)


class UserSerializer(serializers.ModelSerializer):
    avatar = serializers.SerializerMethodField()
    followed = serializers.BooleanField()
    follows_me = serializers.BooleanField()
    post_count = serializers.IntegerField()
    follower_count = serializers.IntegerField()
    following_count = serializers.IntegerField()

    class Meta:
        model = User
        fields = [
            "username", "avatar", "date_joined", "followed", "follows_me",
            "post_count", "follower_count", "following_count",
        ]  # fmt: skip

    def get_avatar(self, user):
        return avatar_url(user)
