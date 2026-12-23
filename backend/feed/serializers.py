from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework import serializers

from .models import InviteCode, Post, User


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


class PostSerializer(serializers.ModelSerializer):
    author = serializers.CharField(source="author.username")
    image_url = serializers.SerializerMethodField()
    like_count = serializers.IntegerField()
    liked = serializers.BooleanField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ["id", "author", "caption", "image_url", "width", "height", "created_at", "like_count", "liked", "mine"]

    def get_image_url(self, post):
        # Lên AWS chỗ này đổi thành đường dẫn CloudFront, giao diện không phải sửa.
        return f"/api/posts/{post.id}/image"

    def get_mine(self, post):
        return post.author_id == self.context["request"].user.id
