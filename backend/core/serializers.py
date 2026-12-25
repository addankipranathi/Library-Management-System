from rest_framework import serializers
from .models import User, Book, Transaction, Message
from django.contrib.auth import get_user_model

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ('id', 'username', 'password', 'role', 'name', 'unread_count')
        extra_kwargs = {'password': {'write_only': True}}

    def get_unread_count(self, obj):
        request = self.context.get('request')
        if request and request.user.is_authenticated:
            return Message.objects.filter(sender=obj, receiver=request.user, is_read=False).count()
        return 0

    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user

class BookSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(required=False)
    class Meta:
        model = Book
        fields = '__all__'

from django.utils import timezone

class TransactionSerializer(serializers.ModelSerializer):
    user_name = serializers.ReadOnlyField(source='user.username')
    book_title = serializers.ReadOnlyField(source='book.title')
    fine = serializers.SerializerMethodField()
    
    class Meta:
        model = Transaction
        fields = '__all__'

    def get_fine(self, obj):
        if obj.status == 'issued' and obj.return_date:
            today = timezone.now().date()
            if today > obj.return_date:
                days_late = (today - obj.return_date).days
                return float(days_late * 1.00)
        return float(obj.fine)

class MessageSerializer(serializers.ModelSerializer):
    sender_username = serializers.ReadOnlyField(source='sender.username')
    receiver_username = serializers.ReadOnlyField(source='receiver.username')

    class Meta:
        model = Message
        fields = '__all__'
        read_only_fields = ('sender', 'receiver', 'timestamp', 'is_read')
