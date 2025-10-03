"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu"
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
import {
  Package,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Calendar,
  Percent,
  Filter,
  Bell,
  Send,
  X,
  IndianRupee,
} from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"

interface PackageType {
  id: string;
  name: string;
  description: string;
  duration_days: number;
  price: number;
  discount: number;
  subscribers: number;
  isActive: boolean;
  notificationSent: boolean;
  responses: any[];
  activity_ids: string[];
}

export default function PackagesPage() {
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editPackage, setEditPackage] = useState<any>(null);
  const [editCustomDuration, setEditCustomDuration] = useState("");

  // Open edit dialog and prefill fields
  const openEditDialog = (pkg: PackageType) => {
    setEditPackage({
      ...pkg,
      activity_ids: pkg.activity_ids || []
    });
    setIsEditDialogOpen(true);
  };

  // Handle update package
  const handleUpdatePackage = async () => {
    const durationDays = editPackage.duration_days === 'custom'
      ? parseInt(editCustomDuration)
      : parseInt(editPackage.duration_days);

    if (!editPackage.name || !durationDays || !editPackage.price) {
      toast.error("Please fill in all required fields!");
      return;
    }

    if (editPackage.duration_days === 'custom' && (!editCustomDuration || isNaN(parseInt(editCustomDuration)) || parseInt(editCustomDuration) <= 0)) {
      toast.error("Please enter a valid custom duration!");
      return;
    }

    setIsLoading(true);
    try {
      const updateData = {
        id: editPackage.id,
        name: editPackage.name,
        description: editPackage.description || null,
        duration_days: durationDays,
        price: parseFloat(editPackage.price),
        discount: editPackage.discount ? parseFloat(editPackage.discount) : null,
        activity_ids: editPackage.activity_ids || []
      };
      const response = await fetch("/api/packages", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updateData),
      });
      const result = await response.json();
      if (response.ok && result.data && result.error === null) {
        fetchPackages();
        setIsEditDialogOpen(false);
        setEditPackage(null);
        toast.success("Package updated successfully!");
      } else {
        toast.error(result.error || "Failed to update package");
      }
    } catch (error) {
      toast.error("Failed to update package. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const [packages, setPackages] = useState<PackageType[]>([])
  const [subscribersByPackage, setSubscribersByPackage] = useState<Record<string, number>>({})
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false)
  const [selectedPackage, setSelectedPackage] = useState<any>(null)
  const [notificationType, setNotificationType] = useState<"all" | "interested">("all")
  const [isLoading, setIsLoading] = useState(false)
  const [customDuration, setCustomDuration] = useState("")
  const [newPackage, setNewPackage] = useState({
    name: "",
    description: "",
    duration_days: "",
    price: "",
    discount: "",
    activity_ids: [] as string[],
  })
  const [activities, setActivities] = useState<any[]>([])

  async function fetchActivities() {
    const response = await fetch("/api/activities", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    const result = await response.json();
    if (Array.isArray(result.data)) {
      const formatted = result.data.map((activity: any) => ({
        id: activity.id,
        name: activity.name,
      }));
      setActivities(formatted);
    }
  }

  async function fetchPackages() {
    try {
      const response = await fetch("/api/packages", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });
      const result = await response.json();
      if (Array.isArray(result.data)) {
        const formatted = result.data.map((pkg: any) => ({
          id: pkg.id,
          name: pkg.name,
          description: pkg.description || "",
          duration_days: pkg.duration_days,
          price: pkg.price,
          discount: pkg.discount || 0,
          subscribers: 0,
          isActive: pkg.is_active,
          notificationSent: pkg.notification_sent || false,
          responses: Array.isArray(pkg.responses) ? pkg.responses : [],
          activity_ids: Array.isArray(pkg.activity_ids) ? pkg.activity_ids : [],
        }));
        setPackages(formatted);
      }
    } catch (error) {
      console.error("Error fetching packages:", error);
      toast.error("Failed to fetch packages. Please try again.");
    }
  }

  useEffect(() => {
    fetchPackages()
    fetchActivities()
  }, [])

  // Compute dynamic subscribers per package using latest payments
  useEffect(() => {
    const computeSubscribers = async () => {
      try {
        if (!packages || packages.length === 0) {
          setSubscribersByPackage({})
          return
        }

        const res = await fetch('/api/members/latest-payments')
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`)
        const result = await res.json()
        const latestPayments: Record<string, any> = result.data || {}

        const today = new Date(); today.setHours(0, 0, 0, 0)
        const counts: Record<string, number> = {}
        const paymentsArray = Object.values(latestPayments) as any[]

        for (const p of paymentsArray) {
          const pkgId = p?.package_id
          if (!pkgId) continue

          let status: 'done' | 'complete' | 'active' | 'pending' | undefined
          if (p?.due_date) {
            const due = new Date(p.due_date); due.setHours(0, 0, 0, 0)
            if (p?.direction === 'debit' || p?.mark === true) {
              status = 'done'
            } else if (today.getTime() === due.getTime()) {
              status = 'complete'
            } else if (today < due) {
              status = 'active'
            } else {
              status = 'pending'
            }
          }

          if (status === 'active' || status === 'pending') {
            counts[pkgId] = (counts[pkgId] || 0) + 1
          }
        }

        setSubscribersByPackage(counts)
      } catch (err) {
        console.error('Failed to compute subscribers:', err)
        setSubscribersByPackage({})
      }
    }

    computeSubscribers()
  }, [packages])

  const filteredPackages = packages.filter((pkg) => {
    const matchesSearch =
      pkg.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pkg.description.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && pkg.isActive) ||
      (statusFilter === "inactive" && !pkg.isActive)
    return matchesSearch && matchesStatus
  })

  const getDurationText = (days: number) => {
    if (days === 30) return "Monthly"
    if (days === 90) return "Quarterly"
    if (days === 180) return "Half Yearly"
    if (days === 365) return "Annual"
    return `${days} days`
  }

  const getDiscountedPrice = (price: number, discount: number) => {
    if (!discount) return price
    return price - (price * discount) / 100
  }

  const handleAddPackage = async () => {
    if (packages.length >= 5) {
      toast.error("Maximum 5 packages allowed!")
      return
    }

    const durationDays = newPackage.duration_days === 'custom'
      ? parseInt(customDuration)
      : parseInt(newPackage.duration_days);

    if (!newPackage.name || !durationDays || !newPackage.price) {
      toast.error("Please fill in all required fields!")
      return
    }

    if (newPackage.duration_days === 'custom' && (!customDuration || isNaN(parseInt(customDuration)) || parseInt(customDuration) <= 0)) {
      toast.error("Please enter a valid custom duration!");
      return;
    }

    setIsLoading(true)

    try {
      const packageData = {
        name: newPackage.name,
        description: newPackage.description || null,
        duration_days: durationDays,
        price: parseFloat(newPackage.price),
        discount: newPackage.discount ? parseFloat(newPackage.discount) : null,
        activity_ids: newPackage.activity_ids,
      }

      const response = await fetch("/api/packages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(packageData),
      })

      const result = await response.json()
      console.log("[handleAddPackage] API result:", result)

      if (response.ok && result.data && result.error === null) {
        fetchPackages();

        // Reset form
        setNewPackage({
          name: "",
          description: "",
          duration_days: "30",
          price: "",
          discount: "",
          activity_ids: [],
        })
        setIsAddDialogOpen(false)
        toast.success("Package added successfully!")
      } else {
        toast.error(result.error || "Failed to add package")
      }
    } catch (error) {
      console.error("Error adding package:", error)
      toast.error("Failed to add package. Please try again.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeletePackage = async (id: string) => {
    try {
      const response = await fetch(`/api/packages?id=${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (response.ok && !result.error) {
        fetchPackages();
        toast.success("Package deleted successfully!");
      } else {
        toast.error(result.error || "Failed to delete package");
      }
    } catch (error) {
      toast.error("Failed to delete package. Please try again.");
    }
  }

  const handleSendNotification = async () => {
    if (!selectedPackage) return

    const recipients = notificationType === "all" ? "all members" : `members interested in ${selectedPackage.name}`

    try {
      const response = await fetch("/api/notifications/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          type: "package_notification",
          package_id: selectedPackage.id,
          notification_type: notificationType,
          title: `${selectedPackage.name} - Package Update`,
          message: `Check out our ${selectedPackage.name}`,
        }),
      })

      const result = await response.json()
      if (result.data) {
        setPackages(packages.map((pkg) => (pkg.id === selectedPackage.id ? { ...pkg, notificationSent: true } : pkg)))

        toast.success(`Notifications sent to ${recipients}! 📧`)
        setIsNotificationDialogOpen(false)
        setSelectedPackage(null)
      }
    } catch (error) {
      toast.error("Failed to send notifications")
    }
  }

  const togglePackageStatus = async (id: string) => {
    try {
      const pack = packages.find(pkg => pkg.id === id)
      if (!pack) return

      const res = await fetch(`/api/packages/status?id=${id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ status: !pack.isActive }),
      })
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      fetchPackages();

      toast.success(`Package ${pack.isActive ? "deactivated" : "activated"} successfully!`)

    } catch (error) {
      console.error('Error toggling activity status:', error)
      toast.error("Failed to update activity status. Please try again.")
    }
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  }

  return (
    <motion.div
      className="flex-1 space-y-4 p-4 md:p-8 pt-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      {/* Header */}
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Packages</h2>
          <p className="text-muted-foreground">
            Manage membership packages with notifications (Max 5 packages)
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button className="bg-emerald-600 hover:bg-emerald-700" disabled={packages.length >= 5}>
                <Plus className="mr-2 h-4 w-4" />
                Add Package {packages.length >= 5 && "(Max Reached)"}
              </Button>
            </motion.div>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Package</DialogTitle>
              <DialogDescription>Create a new membership package</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Name*
                </Label>
                <Input
                  id="name"
                  value={newPackage.name}
                  onChange={(e) => setNewPackage({ ...newPackage, name: e.target.value })}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={newPackage.description}
                  onChange={(e) => setNewPackage({ ...newPackage, description: e.target.value })}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="duration_days" className="text-right">
                  Duration (days)*
                </Label>
                <Select
                  onValueChange={(value) => setNewPackage({ ...newPackage, duration_days: value })}
                  disabled={isLoading}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 days (Monthly)</SelectItem>
                    <SelectItem value="90">90 days (Quarterly)</SelectItem>
                    <SelectItem value="180">180 days (Half Yearly)</SelectItem>
                    <SelectItem value="365">365 days (Annual)</SelectItem>
                    <SelectItem value="custom">Custom days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {newPackage.duration_days === "custom" && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="custom-duration" className="text-right">
                    Custom Days*
                  </Label>
                  <Input
                    id="custom-duration"
                    type="number"
                    min="1"
                    placeholder="Enter number of days"
                    value={customDuration}
                    onChange={(e) => setCustomDuration(e.target.value)}
                    className="col-span-3"
                    disabled={isLoading}
                  />
                </div>
              )}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="price" className="text-right">
                  Price* (₹)
                </Label>
                <Input
                  id="price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={newPackage.price}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setNewPackage({
                      ...newPackage,
                      price: value >= 0 ? e.target.value : "0"
                    });
                  }}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="discount" className="text-right">
                  Discount (%)
                </Label>
                <Input
                  id="discount"
                  type="number"
                  min="0"
                  max="100"
                  value={newPackage.discount}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    let newValue = value >= 0 ? e.target.value : "0";
                    if (value > 100) newValue = "100";
                    setNewPackage({
                      ...newPackage,
                      discount: newValue
                    });
                  }}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              
              {/* Activities Section */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right mt-2">Activities</Label>
                <div className="col-span-3 space-y-3">
                  {/* Current activities list */}
                  {newPackage.activity_ids.length > 0 && (
                    <div className="space-y-2">
                      {newPackage.activity_ids.map((activityId: string, index: number) => {
                        const activity = activities.find(a => a.id === activityId);
                        return (
                          <div key={index} className="flex items-center justify-between bg-muted p-2 rounded-md">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {activity?.name || 'Unknown Activity'}
                              </Badge>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setNewPackage({
                                ...newPackage,
                                activity_ids: newPackage.activity_ids.filter((_: string, i: number) => i !== index)
                              })}
                              className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground"
                              disabled={isLoading}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Activities dropdown */}
                  <div className="relative">
                    <Select
                      onValueChange={(value) => {
                        if (value && !newPackage.activity_ids.includes(value)) {
                          setNewPackage({
                            ...newPackage,
                            activity_ids: [...newPackage.activity_ids, value]
                          });
                        }
                      }}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select activities to include" />
                      </SelectTrigger>
                      <SelectContent>
                        {activities
                          .filter(activity => !newPackage.activity_ids.includes(activity.id))
                          .map((activity) => (
                            <SelectItem key={activity.id} value={activity.id}>
                              <div className="flex items-center justify-between w-full">
                                <span>{activity.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {newPackage.activity_ids.length === 0 && (
                    <p className="text-xs text-muted-foreground">No activities selected. Select activities from the dropdown above.</p>
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsAddDialogOpen(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button
                onClick={handleAddPackage}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={!newPackage.name || isLoading}
              >
                {isLoading ? "Adding..." : "Add Package"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {[
          { title: "Total Packages", value: `${packages.length}/5`, icon: Package, color: "text-blue-600" },
          {
            title: "Active Packages",
            value: packages.filter((p) => p.isActive).length,
            icon: Package,
            color: "text-green-600",
          },
          {
            title: "With Notifications",
            value: packages.filter((p) => p.notificationSent).length,
            icon: Bell,
            color: "text-purple-600",
          },
        ].map((stat, index) => (
          <motion.div key={stat.title} variants={itemVariants}>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <motion.div
                  className="text-2xl font-bold"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", stiffness: 100, delay: index * 0.1 }}
                >
                  {stat.value}
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Filters and Search */}
      <motion.div
        className="flex flex-col sm:flex-row gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search packages..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Packages</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Packages Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Packages List</CardTitle>
            <CardDescription>
              Manage all membership packages with automatic notifications and member responses.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">Package</TableHead>
                  <TableHead className="text-center">Duration</TableHead>
                  <TableHead className="text-center">Price</TableHead>
                  <TableHead className="text-center">Activities</TableHead>
                  <TableHead className="text-center">Notifications</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPackages.map((pkg, index) => (
                  <tr
                    key={pkg.id}
                    className="hover:bg-muted/50"
                  >
                    <TableCell className="font-medium text-center">
                      <div>
                        <div className="font-medium">{pkg.name}</div>
                        <div className="text-sm text-muted-foreground">{pkg.description}</div>
                        <div className="text-xs text-muted-foreground mt-1">{subscribersByPackage[pkg.id] || 0} subscribers</div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center">
                        <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                        {getDurationText(pkg.duration_days)}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="space-y-1">
                        {pkg.discount > 0 ? (
                          <>
                            <div className="flex items-center justify-center">
                              <span className="font-medium text-green-600">
                                ₹{getDiscountedPrice(pkg.price, pkg.discount).toFixed(2)}
                              </span>
                            </div>
                            <div className="text-xs text-muted-foreground line-through">₹{pkg.price.toFixed(2)}</div>
                            <Badge variant="secondary" className="bg-green-100 text-green-800">
                              <Percent className="mr-1 h-3 w-3" />
                              {pkg.discount}% OFF
                            </Badge>
                          </>
                        ) : (
                          <div className="flex items-center justify-center">
                            <IndianRupee className="mr-1 h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{pkg.price.toFixed(2)}</span>
                          </div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="space-y-2">
                        {pkg.activity_ids && pkg.activity_ids.length > 0 ? (
                          <div className="space-y-1">
                            <div className="flex flex-wrap gap-1 justify-center">
                              {pkg.activity_ids.slice(0, 2).map((activityId: string, idx: number) => {
                                const activity = activities.find(a => a.id === activityId);
                                return (
                                  <Badge key={idx} variant="secondary" className="text-xs">
                                    {activity?.name || 'Unknown'}
                                  </Badge>
                                );
                              })}
                              {pkg.activity_ids.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{pkg.activity_ids.length - 2} more
                                </Badge>
                              )}
                            </div>
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">No activities</span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 justify-center">
                          <Badge variant={pkg.notificationSent ? "secondary" : "destructive"}>
                            {pkg.notificationSent ? "Sent" : "Pending"}
                          </Badge>
                        </div>
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedPackage(pkg)
                              setNotificationType("all")
                              setIsNotificationDialogOpen(true)
                            }}
                          >
                            <Send className="h-3 w-3 mr-1" />
                            All
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedPackage(pkg)
                              setNotificationType("interested")
                              setIsNotificationDialogOpen(true)
                            }}
                          >
                            <Bell className="h-3 w-3 mr-1" />
                            Interested
                          </Button>
                        </div>
                        {pkg.responses && pkg.responses.length > 0 && (
                          <div className="text-xs text-muted-foreground">{pkg.responses.length} responses</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge variant={pkg.isActive ? "default" : "secondary"}>
                        {pkg.isActive ? "Active" : "Inactive"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-center">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => openEditDialog(pkg)}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => togglePackageStatus(pkg.id)}>
                            <Package className="mr-2 h-4 w-4" />
                            {pkg.isActive ? "Deactivate" : "Activate"}
                          </DropdownMenuItem>
                          <DropdownMenuItem className="text-red-600" onClick={() => handleDeletePackage(pkg.id)}>
                            <Trash2 className="mr-2 h-4 w-4" />
                            Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </tr>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Package Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Package</DialogTitle>
            <DialogDescription>Update the details of your package.</DialogDescription>
          </DialogHeader>
          {editPackage && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-name" className="text-right">Name*</Label>
                <Input
                  id="edit-name"
                  value={editPackage.name}
                  onChange={e => setEditPackage({ ...editPackage, name: e.target.value })}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-description" className="text-right">Description</Label>
                <Textarea
                  id="edit-description"
                  value={editPackage.description}
                  onChange={e => setEditPackage({ ...editPackage, description: e.target.value })}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-duration" className="text-right">Duration*</Label>
                <Select
                  value={String(editPackage.duration_days)}
                  onValueChange={value => setEditPackage({ ...editPackage, duration_days: value })}
                  disabled={isLoading}
                >
                  <SelectTrigger className="col-span-3">
                    <SelectValue placeholder="Select duration" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="30">30 days (Monthly)</SelectItem>
                    <SelectItem value="90">90 days (Quarterly)</SelectItem>
                    <SelectItem value="180">180 days (Half Yearly)</SelectItem>
                    <SelectItem value="365">365 days (Annual)</SelectItem>
                    <SelectItem value="custom">Custom days</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {editPackage?.duration_days === 'custom' && (
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="edit-custom-duration" className="text-right">
                    Custom Days*
                  </Label>
                  <Input
                    id="edit-custom-duration"
                    type="number"
                    min="1"
                    placeholder="Enter number of days"
                    value={editCustomDuration}
                    onChange={e => setEditCustomDuration(e.target.value)}
                    className="col-span-3"
                    disabled={isLoading}
                  />
                </div>
              )}
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-price" className="text-right">Price* (₹)</Label>
                <Input
                  id="edit-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={editPackage.price}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    setEditPackage({
                      ...editPackage,
                      price: value >= 0 ? e.target.value : "0"
                    });
                  }}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="edit-discount" className="text-right">Discount (%)</Label>
                <Input
                  id="edit-discount"
                  type="number"
                  min="0"
                  max="100"
                  value={editPackage.discount}
                  onChange={(e) => {
                    const value = parseFloat(e.target.value);
                    let newValue = value >= 0 ? e.target.value : "0";
                    if (value > 100) newValue = "100";
                    setEditPackage({
                      ...editPackage,
                      discount: newValue
                    });
                  }}
                  className="col-span-3"
                  disabled={isLoading}
                />
              </div>
              
              {/* Activities Edit */}
              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right mt-2">Activities</Label>
                <div className="col-span-3 space-y-3">
                  {/* Current activities list */}
                  {editPackage.activity_ids && editPackage.activity_ids.length > 0 && (
                    <div className="space-y-2">
                      {editPackage.activity_ids.map((activityId: string, index: number) => {
                        const activity = activities.find(a => a.id === activityId);
                        return (
                          <div key={index} className="flex items-center justify-between bg-muted p-2 rounded-md">
                            <div className="flex items-center gap-2">
                              <Badge variant="outline" className="text-xs">
                                {activity?.name || 'Unknown Activity'}
                              </Badge>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditPackage({
                                ...editPackage,
                                activity_ids: editPackage.activity_ids.filter((_: string, i: number) => i !== index)
                              })}
                              className="h-6 w-6 p-0 hover:bg-destructive hover:text-destructive-foreground"
                              disabled={isLoading}
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Activities dropdown */}
                  <div className="relative">
                    <Select
                      onValueChange={(value) => {
                        if (value && editPackage.activity_ids && !editPackage.activity_ids.includes(value)) {
                          setEditPackage({
                            ...editPackage,
                            activity_ids: [...editPackage.activity_ids, value]
                          });
                        }
                      }}
                      disabled={isLoading}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select activities to include" />
                      </SelectTrigger>
                      <SelectContent>
                        {activities
                          .filter(activity => !editPackage.activity_ids?.includes(activity.id))
                          .map((activity) => (
                            <SelectItem key={activity.id} value={activity.id}>
                              <div className="flex items-center justify-between w-full">
                                <span>{activity.name}</span>
                              </div>
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {(!editPackage.activity_ids || editPackage.activity_ids.length === 0) && (
                    <p className="text-xs text-muted-foreground">No activities selected. Select activities from the dropdown above.</p>
                  )}
                </div>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              onClick={handleUpdatePackage}
              className="bg-emerald-600 hover:bg-emerald-700"
              disabled={
                isLoading ||
                !editPackage ||
                !editPackage.name ||
                !editPackage.duration_days ||
                !editPackage.price
              }
            >
              {isLoading ? "Updating..." : "Update Package"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Send Notification Dialog */}
      <Dialog open={isNotificationDialogOpen} onOpenChange={setIsNotificationDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-blue-600" />
              Send Package Notification
            </DialogTitle>
            <DialogDescription>
              Send notification for "{selectedPackage?.name}" to{" "}
              {notificationType === "all" ? "all members" : "interested members"}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-sm font-medium mb-2">Package Details:</p>
              <div className="space-y-1 text-sm">
                <p>
                  <strong>Name:</strong> {selectedPackage?.name}
                </p>
                <p>
                  <strong>Price:</strong> ₹{selectedPackage?.price}
                </p>
                <p>
                  <strong>Subscribers:</strong> {selectedPackage?.subscribers}
                </p>
              </div>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-blue-800">
                {notificationType === "all"
                  ? "This will send notifications to all gym members about this package."
                  : "This will send notifications to members who have shown interest in this package."}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsNotificationDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSendNotification} className="bg-blue-600 hover:bg-blue-700">
              Send Notification
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
