from rest_framework import authentication


class SessionAuthentication(authentication.SessionAuthentication):
    # Có header này thì chưa đăng nhập trả về 401; mặc định DRF trả 403, lẫn với "không có quyền".
    def authenticate_header(self, request):
        return "Session"
