from rest_framework import viewsets, status, generics, permissions
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.views import APIView
from django.db import models
from django.db.models import Count, Sum
from .models import User, Book, Transaction, Message
from .serializers import UserSerializer, BookSerializer, TransactionSerializer, MessageSerializer
from django.utils import timezone
from datetime import timedelta
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        token['username'] = user.username
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['role'] = self.user.role
        data['username'] = self.user.username
        data['user_id'] = self.user.id
        return data

class CustomTokenObtainPairView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer

class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.AllowAny]

    def perform_create(self, serializer):
        # Only students can register from UI
        serializer.save(role='student')

class BookViewSet(viewsets.ModelViewSet):
    queryset = Book.objects.all()
    serializer_class = BookSerializer

    def get_permissions(self):
        if self.action in ['list', 'retrieve']:
            return [permissions.IsAuthenticated()]
        return [permissions.IsAdminUser()]

class TransactionViewSet(viewsets.ModelViewSet):
    queryset = Transaction.objects.all()
    serializer_class = TransactionSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'admin':
            return Transaction.objects.all()
        return Transaction.objects.filter(user=user)

    @action(detail=False, methods=['post'])
    def request_book(self, request):
        book_id = request.data.get('book_id')
        book = Book.objects.get(id=book_id)
        
        # Check for existing pending or issued requests
        exists = Transaction.objects.filter(
            user=request.user, 
            book=book, 
            status__in=['pending', 'issued']
        ).exists()
        
        if exists:
            return Response({'error': 'You already have a pending or issued request for this book'}, status=status.HTTP_400_BAD_REQUEST)

        if book.quantity > 0:
            transaction = Transaction.objects.create(
                user=request.user,
                book=book,
                status='pending'
            )
            return Response(TransactionSerializer(transaction).data, status=status.HTTP_201_CREATED)
        return Response({'error': 'Book not available'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def issue_book(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
        transaction = self.get_object()
        if transaction.status == 'pending':
            transaction.status = 'issued'
            transaction.issue_date = timezone.now().date()
            transaction.return_date = timezone.now().date() + timedelta(days=14)
            transaction.book.quantity -= 1
            transaction.book.save()
            transaction.save()
            return Response(TransactionSerializer(transaction).data)
        return Response({'error': 'Invalid request'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def reject_request(self, request, pk=None):
        if request.user.role != 'admin':
            return Response({'error': 'Unauthorized'}, status=status.HTTP_403_FORBIDDEN)
        
        transaction = self.get_object()
        if transaction.status == 'pending':
            transaction.status = 'rejected'
            transaction.save()
            return Response(TransactionSerializer(transaction).data)
        return Response({'error': 'Invalid request'}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['post'])
    def return_book(self, request, pk=None):
        transaction = self.get_object()
        if transaction.status == 'issued':
            transaction.status = 'returned'
            # Fine calculation
            today = timezone.now().date()
            if today > transaction.return_date:
                days_late = (today - transaction.return_date).days
                transaction.fine = days_late * 1.00 # ₹1 per day
            
            transaction.book.quantity += 1
            transaction.book.save()
            transaction.save()
            return Response(TransactionSerializer(transaction).data)
        return Response({'error': 'Invalid request'}, status=status.HTTP_400_BAD_REQUEST)

class MessageViewSet(viewsets.ModelViewSet):
    queryset = Message.objects.all()
    serializer_class = MessageSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        other_user_id = self.request.query_params.get('other_user_id')
        
        if other_user_id:
            # Filter messages between user and other_user
            return Message.objects.filter(
                models.Q(sender=user, receiver_id=other_user_id) | 
                models.Q(sender_id=other_user_id, receiver=user)
            ).order_by('timestamp')
            
        if user.role == 'student':
            # Students only chat with admin
            admin = User.objects.filter(role='admin').first()
            if admin:
                return Message.objects.filter(
                    models.Q(sender=user, receiver=admin) | 
                    models.Q(sender=admin, receiver=user)
                ).order_by('timestamp')
        
        # Admins must select a student (other_user_id) to see messages
        return Message.objects.none()

    def perform_create(self, serializer):
        receiver_id = self.request.data.get('receiver_id')
        try:
            receiver = User.objects.get(id=receiver_id)
            serializer.save(sender=self.request.user, receiver=receiver)
        except User.DoesNotExist:
            raise serializers.ValidationError({"receiver_id": "User not found"})

    @action(detail=False, methods=['get'])
    def notifications(self, request):
        unread_count = Message.objects.filter(receiver=request.user, is_read=False).count()
        return Response({'unread_count': unread_count})

    @action(detail=False, methods=['post'])
    def mark_read(self, request):
        sender_id = request.data.get('sender_id')
        Message.objects.filter(sender_id=sender_id, receiver=request.user, is_read=False).update(is_read=True)
        return Response({'status': 'marked as read'})

class StatsView(APIView):
    permission_classes = [permissions.IsAdminUser]

    def get(self, request):
        total_books = Book.objects.aggregate(total=Sum('quantity'))['total'] or 0
        total_students = User.objects.filter(role='student').count()
        total_issued = Transaction.objects.filter(status='issued').count()
        
        return Response({
            'total_books': total_books,
            'total_students': total_students,
            'total_issued_books': total_issued
        })

class UserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == 'admin':
            return User.objects.filter(role='student')
        return User.objects.filter(role='admin')
