<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class SubmissionReceived extends Notification implements ShouldQueue
{
    use Queueable;

    public int $tries = 3;

    public function __construct(public int $submissionId, public string $formTitle)
    {
        $this->afterCommit();
    }

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('طلب جديد — '.$this->formTitle)
            ->greeting('طلب جديد من موقع Salemax')
            ->line('النموذج: '.$this->formTitle)
            ->line('رقم الطلب: '.$this->submissionId)
            ->action('عرض الطلبات في لوحة الإدارة', url('/admin'));
    }
}
