"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { UserX, UserCheck, AlertTriangle, CheckCircle, DollarSign } from "lucide-react"
import { toast } from "sonner"

interface Member {
  id: string
  full_name: string
  email: string
  phone: string
  status: string
  package_name?: string
  package_end_date?: string
  cancellation_reason?: string
  cancellation_date?: string
}

interface MemberQuickActionsProps {
  member: Member
  onMemberUpdate: (member: Member) => void
}

export function MemberQuickActions({ member, onMemberUpdate }: MemberQuickActionsProps) {
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [reactivateDialogOpen, setReactivateDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)

  const [cancelForm, setCancelForm] = useState({
    reason: "",
    effectiveDate: new Date().toISOString().split("T")[0],
    refundAmount: "",
    notes: "",
  })

  const [reactivateForm, setReactivateForm] = useState({
    packageId: "",
    startDate: new Date().toISOString().split("T")[0],
    promoCode: "",
    notes: `Welcome back ${member.full_name}! We're excited to have you return to our gym family.`,
  })

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "active":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      case "dormant":
        return "bg-orange-100 text-orange-800"
      case "inactive":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleCancelMembership = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/members/${member.id}/cancel-membership`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(cancelForm),
      })

      const result = await response.json()

      if (result.data) {
        onMemberUpdate({ ...member, ...result.data })
        setCancelDialogOpen(false)
        toast.success("Membership cancelled successfully", {
          description: `${member.full_name}'s membership has been cancelled.`,
        })
      } else {
        toast.error("Failed to cancel membership")
      }
    } catch (error) {
      console.error("Error cancelling membership:", error)
      toast.error("Failed to cancel membership")
    } finally {
      setLoading(false)
    }
  }

  const handleReactivateMembership = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/members/${member.id}/reactivate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(reactivateForm),
      })

      const result = await response.json()

      if (result.data) {
        onMemberUpdate({ ...member, ...result.data })
        setReactivateDialogOpen(false)
        toast.success("Membership reactivated! 🎉", {
          description: `${member.full_name} is now an active member again.`,
        })
      } else {
        toast.error("Failed to reactivate membership")
      }
    } catch (error) {
      console.error("Error reactivating membership:", error)
      toast.error("Failed to reactivate membership")
    } finally {
      setLoading(false)
    }
  }

  const cancellationReasons = [
    "Financial constraints",
    "Moving to different location",
    "Health issues",
    "Dissatisfied with services",
    "Found alternative gym",
    "Temporary break",
    "Other",
  ]

  const packages = [
    { id: "basic-monthly", name: "Basic Monthly - $49.99" },
    { id: "premium-monthly", name: "Premium Monthly - $89.99" },
    { id: "basic-quarterly", name: "Basic Quarterly - $129.99" },
    { id: "premium-annual", name: "Premium Annual - $899.99" },
  ]

  return (
    <div className="flex items-center gap-2">
      <Badge className={getStatusColor(member.status)}>{member.status}</Badge>

      {member.status === "Active" && (
        <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-red-600 hover:text-red-700 bg-transparent">
              <UserX className="h-4 w-4 mr-1" />
              Cancel
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5 text-red-600" />
                Cancel Membership
              </DialogTitle>
              <DialogDescription>
                Cancel {member.full_name}'s membership. This action will change their status to cancelled.
              </DialogDescription>
            </DialogHeader>

            <Card className="border-red-200 bg-red-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Member Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Name:</span>
                  <span className="font-medium">{member.full_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Email:</span>
                  <span>{member.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Current Package:</span>
                  <span>{member.package_name || "No package"}</span>
                </div>
                {member.package_end_date && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Package End Date:</span>
                    <span>{new Date(member.package_end_date).toLocaleDateString()}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <div>
                <Label htmlFor="reason">Cancellation Reason</Label>
                <Select onValueChange={(value) => setCancelForm({ ...cancelForm, reason: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason" />
                  </SelectTrigger>
                  <SelectContent>
                    {cancellationReasons.map((reason) => (
                      <SelectItem key={reason} value={reason}>
                        {reason}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="effectiveDate">Effective Date</Label>
                <Input
                  id="effectiveDate"
                  type="date"
                  value={cancelForm.effectiveDate}
                  onChange={(e) => setCancelForm({ ...cancelForm, effectiveDate: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="refundAmount">Refund Amount (if applicable)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="refundAmount"
                    type="number"
                    placeholder="0.00"
                    className="pl-8"
                    value={cancelForm.refundAmount}
                    onChange={(e) => setCancelForm({ ...cancelForm, refundAmount: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Any additional information about the cancellation..."
                  value={cancelForm.notes}
                  onChange={(e) => setCancelForm({ ...cancelForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setCancelDialogOpen(false)}>
                Keep Active
              </Button>
              <Button
                onClick={handleCancelMembership}
                disabled={loading || !cancelForm.reason}
                className="bg-red-600 hover:bg-red-700"
              >
                {loading ? "Cancelling..." : "Cancel Membership"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {(member.status === "Cancelled" || member.status === "Dormant") && (
        <Dialog open={reactivateDialogOpen} onOpenChange={setReactivateDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" className="text-green-600 hover:text-green-700 bg-transparent">
              <UserCheck className="h-4 w-4 mr-1" />
              Reactivate
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Reactivate Membership
              </DialogTitle>
              <DialogDescription>
                Reactivate {member.full_name}'s membership and assign a new package.
              </DialogDescription>
            </DialogHeader>

            <Card className="border-green-200 bg-green-50">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Welcome Back!</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Member:</span>
                  <span className="font-medium">{member.full_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Previous Status:</span>
                  <span>{member.status}</span>
                </div>
                {member.cancellation_reason && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Cancellation Reason:</span>
                    <span>{member.cancellation_reason}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <div className="space-y-4">
              <div>
                <Label htmlFor="package">Select Package</Label>
                <Select onValueChange={(value) => setReactivateForm({ ...reactivateForm, packageId: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Choose a membership package" />
                  </SelectTrigger>
                  <SelectContent>
                    {packages.map((pkg) => (
                      <SelectItem key={pkg.id} value={pkg.id}>
                        {pkg.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={reactivateForm.startDate}
                  onChange={(e) => setReactivateForm({ ...reactivateForm, startDate: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="promoCode">Promo Code (Optional)</Label>
                <Input
                  id="promoCode"
                  placeholder="Enter promo code"
                  value={reactivateForm.promoCode}
                  onChange={(e) => setReactivateForm({ ...reactivateForm, promoCode: e.target.value })}
                />
              </div>

              <div>
                <Label htmlFor="welcomeNotes">Welcome Back Message</Label>
                <Textarea
                  id="welcomeNotes"
                  value={reactivateForm.notes}
                  onChange={(e) => setReactivateForm({ ...reactivateForm, notes: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setReactivateDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleReactivateMembership}
                disabled={loading || !reactivateForm.packageId}
                className="bg-green-600 hover:bg-green-700"
              >
                {loading ? "Reactivating..." : "Reactivate Membership"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
