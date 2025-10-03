"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Upload, X, FileText, User, CreditCard, Calendar, Phone, Mail, MapPin } from "lucide-react"

interface SmartMemberFormProps {
  onSubmit: (data: any) => void
  loading: boolean
}

export function SmartMemberForm({ onSubmit, loading }: SmartMemberFormProps) {
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    address: "",
    emergency_contact: {
      name: "",
      phone: "",
      relationship: "",
    },
    govt_id_type: "",
    govt_id_num: "",
    balance: "0.00",
    personal_trainer: false,
    pt_amount_paid: "0.00",
    pt_balance_due: "0.00",
    pt_payment_mode: "",
    pt_trainer_name: "",
    pt_joining_date: "",
    pt_expiry_date: "",
    pt_payment_date: "",
    payment_methods: [{ method: "", amount: "" }],
    package_end_date: "",
  })

  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const govtIdTypes = ["Aadhar", "Driving Licence", "Passport", "Voter ID"]
  const paymentMethods = ["Cash", "Credit Card", "Debit Card", "UPI", "Bank Transfer", "Cheque"]
  const trainerNames = ["David Smith", "Maria Rodriguez", "James Wilson", "Lisa Chen"]

  const handleInputChange = (field: string, value: any) => {
    if (field.includes(".")) {
      const [parent, child] = field.split(".")
      setFormData((prev) => ({
        ...prev,
        [parent]: {
          ...(prev[parent as keyof typeof prev] as any),
          [child]: value,
        },
      }))
    } else {
      setFormData((prev) => ({ ...prev, [field]: value }))
    }
  }

  const handlePaymentMethodChange = (index: number, field: string, value: string) => {
    const updatedMethods = [...formData.payment_methods]
    updatedMethods[index] = { ...updatedMethods[index], [field]: value }
    setFormData((prev) => ({ ...prev, payment_methods: updatedMethods }))
  }

  const addPaymentMethod = () => {
    setFormData((prev) => ({
      ...prev,
      payment_methods: [...prev.payment_methods, { method: "", amount: "" }],
    }))
  }

  const removePaymentMethod = (index: number) => {
    if (formData.payment_methods.length > 1) {
      const updatedMethods = formData.payment_methods.filter((_, i) => i !== index)
      setFormData((prev) => ({ ...prev, payment_methods: updatedMethods }))
    }
  }

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    const totalFiles = selectedFiles.length + files.length

    if (totalFiles > 5) {
      alert("Maximum 5 files allowed!")
      return
    }

    const validFiles = files.filter((file) => {
      if (file.size > 10 * 1024 * 1024) {
        alert(`File ${file.name} is too large. Maximum 10MB allowed.`)
        return false
      }
      return true
    })

    setSelectedFiles([...selectedFiles, ...validFiles])
  }

  const removeFile = (index: number) => {
    setSelectedFiles(selectedFiles.filter((_, i) => i !== index))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    const submitData = {
      ...formData,
      attachments: selectedFiles.map((file, index) => ({
        id: Date.now() + index,
        name: file.name,
        size: `${(file.size / (1024 * 1024)).toFixed(1)} MB`,
        type: file.type,
      })),
      date_of_joining: new Date().toISOString().split("T")[0],
      status: "Active",
    }

    onSubmit(submitData)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Personal Information */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-5 w-5" />
            Personal Information
          </CardTitle>
          <CardDescription>Basic member details and contact information</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="full_name">Full Name *</Label>
              <Input
                id="full_name"
                value={formData.full_name}
                onChange={(e) => handleInputChange("full_name", e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email *</Label>
              <div className="relative">
                <Mail className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  className="pl-8"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone *</Label>
              <div className="relative">
                <Phone className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  className="pl-8"
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date_of_birth">Date of Birth</Label>
              <div className="relative">
                <Calendar className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  id="date_of_birth"
                  type="date"
                  value={formData.date_of_birth}
                  onChange={(e) => handleInputChange("date_of_birth", e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gender</Label>
              <Select onValueChange={(value) => handleInputChange("gender", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select gender" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Male">Male</SelectItem>
                  <SelectItem value="Female">Female</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="package_end_date">Package End Date</Label>
              <Input
                id="package_end_date"
                type="date"
                value={formData.package_end_date}
                onChange={(e) => handleInputChange("package_end_date", e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="address">Address</Label>
            <div className="relative">
              <MapPin className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => handleInputChange("address", e.target.value)}
                className="pl-8"
                rows={2}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Government ID */}
      <Card>
        <CardHeader>
          <CardTitle>Government ID</CardTitle>
          <CardDescription>Official identification documents</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="govt_id_type">ID Type</Label>
              <Select onValueChange={(value) => handleInputChange("govt_id_type", value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select ID type" />
                </SelectTrigger>
                <SelectContent>
                  {govtIdTypes.map((type) => (
                    <SelectItem key={type} value={type}>
                      {type}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="govt_id_num">ID Number</Label>
              <Input
                id="govt_id_num"
                value={formData.govt_id_num}
                onChange={(e) => handleInputChange("govt_id_num", e.target.value)}
                placeholder="Enter alphanumeric ID"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      <Card>
        <CardHeader>
          <CardTitle>Emergency Contact</CardTitle>
          <CardDescription>Contact person in case of emergency</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="emergency_name">Contact Name</Label>
              <Input
                id="emergency_name"
                value={formData.emergency_contact.name}
                onChange={(e) => handleInputChange("emergency_contact.name", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency_phone">Contact Phone</Label>
              <Input
                id="emergency_phone"
                value={formData.emergency_contact.phone}
                onChange={(e) => handleInputChange("emergency_contact.phone", e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency_relationship">Relationship</Label>
              <Input
                id="emergency_relationship"
                value={formData.emergency_contact.relationship}
                onChange={(e) => handleInputChange("emergency_contact.relationship", e.target.value)}
                placeholder="e.g., Spouse, Parent"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Balance Tracking */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Balance & Payment Tracking
          </CardTitle>
          <CardDescription>Member balance and payment method details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="balance">Current Balance</Label>
              <Input
                id="balance"
                type="number"
                step="0.01"
                value={formData.balance}
                onChange={(e) => handleInputChange("balance", e.target.value)}
              />
            </div>
          </div>

          <Separator />

          <div className="space-y-4">
            <Label className="text-base font-medium">Payment Methods</Label>
            {formData.payment_methods.map((method, index) => (
              <div key={index} className="flex items-center gap-2 p-3 border rounded-lg">
                <Select
                  value={method.method}
                  onValueChange={(value) => handlePaymentMethodChange(index, "method", value)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Payment method" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.map((pm) => (
                      <SelectItem key={pm} value={pm}>
                        {pm}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  type="number"
                  step="0.01"
                  placeholder="Amount"
                  value={method.amount}
                  onChange={(e) => handlePaymentMethodChange(index, "amount", e.target.value)}
                  className="w-[150px]"
                />
                {formData.payment_methods.length > 1 && (
                  <Button type="button" variant="outline" size="sm" onClick={() => removePaymentMethod(index)}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" onClick={addPaymentMethod}>
              Add Payment Method
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Personal Trainer */}
      <Card>
        <CardHeader>
          <CardTitle>Personal Trainer Options</CardTitle>
          <CardDescription>Personal training services and details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center space-x-2">
            <Checkbox
              id="personal_trainer"
              checked={formData.personal_trainer}
              onCheckedChange={(checked) => handleInputChange("personal_trainer", checked)}
            />
            <Label htmlFor="personal_trainer">Has Personal Trainer</Label>
          </div>

          {formData.personal_trainer && (
            <div className="space-y-4 p-4 border rounded-lg bg-muted/20">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="pt_trainer_name">Trainer Name</Label>
                  <Select onValueChange={(value) => handleInputChange("pt_trainer_name", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select trainer" />
                    </SelectTrigger>
                    <SelectContent>
                      {trainerNames.map((trainer) => (
                        <SelectItem key={trainer} value={trainer}>
                          {trainer}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt_payment_mode">Payment Mode</Label>
                  <Select onValueChange={(value) => handleInputChange("pt_payment_mode", value)}>
                    <SelectTrigger>
                      <SelectValue placeholder="Payment mode" />
                    </SelectTrigger>
                    <SelectContent>
                      {paymentMethods.map((method) => (
                        <SelectItem key={method} value={method}>
                          {method}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt_amount_paid">Amount Paid</Label>
                  <Input
                    id="pt_amount_paid"
                    type="number"
                    step="0.01"
                    value={formData.pt_amount_paid}
                    onChange={(e) => handleInputChange("pt_amount_paid", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt_balance_due">Balance Due</Label>
                  <Input
                    id="pt_balance_due"
                    type="number"
                    step="0.01"
                    value={formData.pt_balance_due}
                    onChange={(e) => handleInputChange("pt_balance_due", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt_joining_date">PT Joining Date</Label>
                  <Input
                    id="pt_joining_date"
                    type="date"
                    value={formData.pt_joining_date}
                    onChange={(e) => handleInputChange("pt_joining_date", e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="pt_expiry_date">PT Expiry Date</Label>
                  <Input
                    id="pt_expiry_date"
                    type="date"
                    value={formData.pt_expiry_date}
                    onChange={(e) => handleInputChange("pt_expiry_date", e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* File Attachments */}
      <Card>
        <CardHeader>
          <CardTitle>File Attachments</CardTitle>
          <CardDescription>Upload member documents and files (Max 5 files, 10MB each)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-2">
            <Input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              onChange={handleFileUpload}
              className="hidden"
              id="file-upload"
            />
            <Label htmlFor="file-upload" className="cursor-pointer">
              <Button type="button" variant="outline" className="w-full bg-transparent">
                <Upload className="mr-2 h-4 w-4" />
                Upload Files (Max 5, 10MB each)
              </Button>
            </Label>
          </div>
          <div className="text-xs text-muted-foreground">Accepted formats: PDF, DOC, DOCX, JPG, JPEG, PNG</div>
          {selectedFiles.length > 0 && (
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {selectedFiles.map((file, index) => (
                <div key={index} className="flex items-center justify-between bg-muted p-2 rounded">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span className="text-sm">{file.name}</span>
                    <span className="text-xs text-muted-foreground">({(file.size / (1024 * 1024)).toFixed(1)} MB)</span>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeFile(index)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Submit Button */}
      <div className="flex justify-end gap-2">
        <Button type="submit" disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
          {loading ? "Adding Member..." : "Add Member"}
        </Button>
      </div>
    </form>
  )
}
