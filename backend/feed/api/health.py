"""Địa chỉ cho hệ thống giám sát gọi."""

import logging

from django.db import connection
from django.http import JsonResponse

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
