import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { type, title, message, recipients, activity_id, package_id, notification_type } = body

    // Simulate notification sending
    const notificationData = {
      id: Date.now().toString(),
      type,
      title,
      message,
      recipients: Array.isArray(recipients) ? recipients : [recipients],
      sent_count: Array.isArray(recipients) ? recipients.length : 1,
      delivery_status: "sent",
      sent_at: new Date().toISOString(),
      activity_id,
      package_id,
      notification_type,
    }

    // In a real implementation, you would:
    // 1. Save to database
    // 2. Send actual notifications (email, SMS, push)
    // 3. Handle delivery status tracking

    console.log("Notification sent:", notificationData)

    return NextResponse.json({
      data: notificationData,
      error: null,
      message: "Notification sent successfully",
    })
  } catch (error) {
    console.error("Notification error:", error)
    return NextResponse.json(
      {
        error: "Failed to send notification",
      },
      { status: 500 },
    )
  }
}
