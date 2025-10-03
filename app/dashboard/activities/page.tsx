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
import { Checkbox } from "@/components/ui/checkbox"
import {
  Activity,
  Plus,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Users,
  Filter,
  Bell,
  Send,
  Loader2,
  Clock,
} from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"

interface Trainer {
  id: string
  first_name: string
  last_name: string
  email?: string
  specializations?: string[]
  employment_type?: string
  status?: string
}

// Updated Activity interface to match API format
interface ActivityData {
  id: string
  name: string
  description: string
  capacity: number
  timing: string
  trainer_ids: string[]
  is_active: boolean
  created_at: string
  owner_id: string
  weekdays?: string[]
}

export default function ActivitiesPage() {
  const [activities, setActivities] = useState<ActivityData[]>([])
  const [trainers, setTrainers] = useState<Trainer[]>([])
  const [loadingTrainers, setLoadingTrainers] = useState(true)
  const [loadingActivities, setLoadingActivities] = useState(true)
  const [participantsByActivity, setParticipantsByActivity] = useState<Record<string, number>>({})

  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isNotificationDialogOpen, setIsNotificationDialogOpen] = useState(false)
  const [selectedActivity, setSelectedActivity] = useState<ActivityData | null>(null)
  const [notificationType, setNotificationType] = useState<"all" | "custom">("all")
  const [customMessage, setCustomMessage] = useState("")



  const [newActivity, setNewActivity] = useState({
    name: "",
    description: "",
    capacity: 20,
    timing: "",
    trainer_ids: [] as string[],
    weekdays: [] as string[],
  })
  const [newTiming, setNewTiming] = useState({
    startHour: "",
    startMinute: "",
    endHour: "",
    endMinute: ""
  })


  const [editActivity, setEditActivity] = useState({
    id: "",
    name: "",
    description: "",
    capacity: 20,
    timing: "",
    trainer_ids: [] as string[],
    weekdays: [] as string[],
  })
  const [editTiming, setEditTiming] = useState({
    startHour: "",
    startMinute: "",
    endHour: "",
    endMinute: ""
  })

  const [updatingActivity, setUpdatingActivity] = useState(false)

  // Helper function to get trainer full name
  const getTrainerName = (trainer: Trainer) => {
    return `${trainer.first_name} ${trainer.last_name}`.trim()
  }

  // Helper function to get trainer specializations as string
  const getTrainerSpecializations = (trainer: Trainer) => {
    return trainer.specializations?.join(", ") || ""
  }

  // Helper function to get trainer names from trainer_ids
  const getTrainerNamesFromIds = (trainerIds: string[]) => {
    return trainerIds.map(id => {
      const trainer = trainers.find(t => t.id === id)
      return trainer ? getTrainerName(trainer) : 'Unknown Trainer'
    })
  }





  // Days of the week
  const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

  // Handle weekday selection for new activity
  const handleWeekdayToggle = (day: string) => {
    setNewActivity(prev => ({
      ...prev,
      weekdays: prev.weekdays.includes(day)
        ? prev.weekdays.filter(d => d !== day)
        : [...prev.weekdays, day]
    }))
  }

  // Handle weekday selection for edit activity
  const handleEditWeekdayToggle = (day: string) => {
    setEditActivity(prev => ({
      ...prev,
      weekdays: prev.weekdays.includes(day)
        ? prev.weekdays.filter(d => d !== day)
        : [...prev.weekdays, day]
    }))
  }

  // Fetch trainers from API
  useEffect(() => {
    const fetchTrainers = async () => {
      try {
        setLoadingTrainers(true)
        const response = await fetch('/api/trainers', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }

        const result = await response.json()

        if (result.data && Array.isArray(result.data)) {
          setTrainers(result.data)
          toast.success(`Trainers loaded successfully! (${result.data.length} trainers)`)
        } else if (result.error) {
          console.error('API returned error:', result.error)
          toast.error(`API Error: ${result.error}`)
          setTrainers([])
        } else {
          console.error('Unexpected API response structure:', result)
          toast.error("Unexpected response format from server")
          setTrainers([])
        }

      } catch (error) {
        console.error('Error fetching trainers:', error)
        toast.error("Failed to load trainers. Please try again.")
        setTrainers([])
      } finally {
        setLoadingTrainers(false)
      }
    }

    const fetchActivities = async () => {
      try {
        setLoadingActivities(true)
        const response = await fetch('/api/activities', {
          method: 'GET',
          headers: {
            'Content-Type': 'application/json',
          },
        })
        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`)
        }
        const result = await response.json()
        if (result.data && Array.isArray(result.data)) {
          setActivities(result.data)
          console.log("Activities loaded:", result.data)
          toast.success(`Activities loaded successfully! (${result.data.length} activities)`)
        } else {
          console.error('API returned error:', result.error)
          toast.error(`API Error: ${result.error}`)
          setActivities([])
        }
      } catch (error) {
        console.error('Error fetching activities:', error)
        toast.error("Failed to load activities. Please try again.")
        setActivities([])
      } finally {
        setLoadingActivities(false)
      }
    }

    fetchActivities()
    fetchTrainers()
  }, [])

  // Fetch latest payments and compute participants per activity (Active or Pending)
  useEffect(() => {
    const computeParticipants = async () => {
      try {
        // Only run after activities are loaded
        if (!activities || activities.length === 0) {
          setParticipantsByActivity({})
          return
        }

        const res = await fetch('/api/members/latest-payments')
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`)
        const result = await res.json()
        const latestPayments: Record<string, any> = result.data || {}

        // Group by activity_id and count only Active or Pending
        const counts: Record<string, number> = {}
        const paymentsArray = Object.values(latestPayments) as any[]
        const today = new Date(); today.setHours(0, 0, 0, 0)

        for (const p of paymentsArray) {
          const actId = p?.activity_id
          if (!actId) continue

          // Compute status similar to members page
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
            counts[actId] = (counts[actId] || 0) + 1
          }
        }

        setParticipantsByActivity(counts)
      } catch (err) {
        console.error('Failed to compute participants:', err)
        setParticipantsByActivity({})
      }
    }

    computeParticipants()
  }, [activities])

  // Fixed filteredActivities with null/undefined checks
  const filteredActivities = activities.filter((activity) => {
    // Add null/undefined checks for activity properties
    const activityName = activity?.name || ""
    const activityDescription = activity?.description || ""

    const matchesSearch =
      activityName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      activityDescription.toLowerCase().includes(searchTerm.toLowerCase())

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && activity?.is_active) ||
      (statusFilter === "inactive" && !activity?.is_active)

    return matchesSearch && matchesStatus
  })


  // Show all filtered activities without pagination
  const displayActivities = filteredActivities

  const handleTrainerChange = (trainerId: string, checked: boolean) => {
    if (checked) {
      setNewActivity({
        ...newActivity,
        trainer_ids: [...newActivity.trainer_ids, trainerId],
      })
    } else {
      setNewActivity({
        ...newActivity,
        trainer_ids: newActivity.trainer_ids.filter((id) => id !== trainerId),
      })
    }
  }

  const handleEditTrainerChange = (trainerId: string, checked: boolean) => {
    if (checked) {
      setEditActivity({
        ...editActivity,
        trainer_ids: [...editActivity.trainer_ids, trainerId],
      })
    } else {
      setEditActivity({
        ...editActivity,
        trainer_ids: editActivity.trainer_ids.filter((id) => id !== trainerId),
      })
    }
  }

  const handleAddActivity = async () => {
    if (activities.length >= 5) {
      toast.error("Maximum 5 activities allowed!")
      return
    }

    if (!newActivity.name || newActivity.trainer_ids.length === 0) {
      toast.error("Please fill in all required fields!")
      return
    }

    const capacity = Number(newActivity.capacity)

    try {
      const res = await fetch('/api/activities', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          ...newActivity,
          capacity: capacity,
          weekdays: newActivity.weekdays,
        }),
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const result = await res.json()
      console.log('API Response:', result)

      if (res.status === 200 || res.status === 201) {
        // Ensure the activity data has all required properties
        const newActivityData = {
          id: result.data?.id || result?.id || Date.now().toString(),
          name: result.data?.name || result?.name || newActivity.name,
          description: result.data?.description || result?.description || newActivity.description,
          capacity: result.data?.capacity || result?.capacity || newActivity.capacity,
          timing: result.data?.timing || result?.timing || newActivity.timing,
          trainer_ids: result.data?.trainer_ids || result?.trainer_ids || newActivity.trainer_ids,
          weekdays: result.data?.weekdays || result?.weekdays || newActivity.weekdays,
          is_active: result.data?.is_active !== undefined ? result.data.is_active : (result?.is_active !== undefined ? result.is_active : true),
          created_at: result.data?.created_at || result?.created_at || new Date().toISOString(),
          owner_id: result.data?.owner_id || result?.owner_id || 'current-user-id'
        }

        setActivities(prev => [...prev, newActivityData])

        // Reset form and close dialog
        setNewActivity({
          name: "",
          description: "",
          capacity: 20,
          timing: "",
          trainer_ids: [],
          weekdays: [],
        })
        setNewTiming({
          startHour: "",
          startMinute: "",
          endHour: "",
          endMinute: ""
        })

        setIsAddDialogOpen(false)

        toast.success("Activity added successfully!")
      } else {
        throw new Error(result.error || result.message || "Failed to add activity")
      }

    } catch (error) {
      console.error('Error adding activity:', error)
      toast.error("Failed to add activity. Please try again.")
    }
  }

  // NEW: Handle edit activity
  const handleEditActivity = async () => {
    if (!editActivity.name || editActivity.trainer_ids.length === 0) {
      toast.error("Please fill in all required fields!")
      return
    }

    const capacity = Number(editActivity.capacity)

    setUpdatingActivity(true)
    try {
      const res = await fetch(`/api/activities?id=${editActivity.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: editActivity.name,
          description: editActivity.description,
          capacity: capacity,
          timing: editActivity.timing,
          trainer_ids: editActivity.trainer_ids,
          weekdays: editActivity.weekdays,
        }),
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const result = await res.json()

      if (result.error) {
        throw new Error(result.error)
      }

      // Update local state
      setActivities(prev => prev.map(activity =>
        activity.id === editActivity.id
          ? {
            ...activity,
            name: editActivity.name,
            description: editActivity.description,
            capacity: Number(editActivity.capacity),
            timing: editActivity.timing,
            trainer_ids: editActivity.trainer_ids,
            weekdays: editActivity.weekdays,
          }
          : activity
      ))

      // Reset form and close dialog
      setEditActivity({
        id: "",
        name: "",
        description: "",
        capacity: 20,
        timing: "",
        trainer_ids: [],
        weekdays: [],
      })
      setEditTiming({
        startHour: "",
        startMinute: "",
        endHour: "",
        endMinute: ""
      })

      setIsEditDialogOpen(false)

      toast.success("Activity updated successfully!")
    } catch (error) {
      console.error('Error updating activity:', error)
      toast.error("Failed to update activity. Please try again.")
    } finally {
      setUpdatingActivity(false)
    }
  }

  // NEW: Open edit dialog with activity data
  const openEditDialog = (activity: ActivityData) => {
    // Parse existing timing
    const timingParts = activity.timing.split(' - ')
    let startHour = '', startMinute = '', endHour = '', endMinute = ''
    if (timingParts.length === 2) {
      const [start, end] = timingParts
      const startParts = start.split(':')
      const endParts = end.split(':')
      if (startParts.length === 2) {
        startHour = startParts[0]
        startMinute = startParts[1]
      }
      if (endParts.length === 2) {
        endHour = endParts[0]
        endMinute = endParts[1]
      }
    }

    setEditActivity({
      id: activity.id,
      name: activity.name,
      description: activity.description,
      capacity: activity.capacity,
      timing: activity.timing,
      trainer_ids: activity.trainer_ids,
      weekdays: activity.weekdays || [],
    })
    setEditTiming({
      startHour,
      startMinute,
      endHour,
      endMinute
    })
    setIsEditDialogOpen(true)
  }

  // FIXED: Delete function to use query parameter instead of route parameter
  const handleDeleteActivity = async (id: string) => {
    try {
      // Changed from /api/activities/${id} to /api/activities?id=${id}
      const res = await fetch(`/api/activities?id=${id}`, {
        method: 'DELETE',
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      const result = await res.json()

      // Check if the deletion was successful
      if (result.error) {
        throw new Error(result.error)
      }

      // Remove from local state
      setActivities(prev => prev.filter(activity => activity.id !== id))
      toast.success("Activity deleted successfully!")
    } catch (error) {
      console.error('Error deleting activity:', error)
      toast.error("Failed to delete activity. Please try again.")
    }
  }

  const handleToggleStatus = async (id: string) => {
    try {
      const activity = activities.find(a => a.id === id)
      if (!activity) return

      const res = await fetch(`/api/activities/status?id=${id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: !activity.is_active
        }),
      })

      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`)
      }

      // Update local state
      setActivities(prev => prev.map(a =>
        a.id === id ? { ...a, is_active: !a.is_active } : a
      ))

      toast.success(`Activity ${activity.is_active ? "deactivated" : "activated"} successfully!`)
    } catch (error) {
      console.error('Error toggling activity status:', error)
      toast.error("Failed to update activity status. Please try again.")
    }
  }

  const handleSendNotification = async () => {
    if (!selectedActivity) return

    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))

      const message =
        notificationType === "custom"
          ? customMessage
          : `Join us for ${selectedActivity.name}!`

      toast.success(`${notificationType === "custom" ? "Custom" : "Standard"} notifications sent! 📧`)
      setIsNotificationDialogOpen(false)
      setSelectedActivity(null)
      setCustomMessage("")
    } catch (error) {
      toast.error("Failed to send notifications")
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
          <h2 className="text-3xl font-bold tracking-tight">Activities</h2>
          <p className="text-muted-foreground">Manage gym activities and classes (Max 5 activities)</p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={activities.length >= 5 || loadingTrainers}
              >
                <Plus className="mr-2 h-4 w-4" />
                {loadingTrainers ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Loading...
                  </>
                ) : (
                  <>Add Activity {activities.length >= 5 && "(Max Reached)"}</>
                )}
              </Button>
            </motion.div>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Activity</DialogTitle>
              <DialogDescription>Create a new activity with trainer assignments.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="name" className="text-right">
                  Name*
                </Label>
                <Input
                  id="name"
                  value={newActivity.name}
                  onChange={(e) => setNewActivity({ ...newActivity, name: e.target.value })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="description" className="text-right">
                  Description
                </Label>
                <Textarea
                  id="description"
                  value={newActivity.description}
                  onChange={(e) => setNewActivity({ ...newActivity, description: e.target.value })}
                  className="col-span-3"
                />
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label htmlFor="capacity" className="text-right">
                  Capacity
                </Label>
                <Input
                  id="capacity"
                  type="number"
                  value={newActivity.capacity}
                  onChange={(e) => setNewActivity({ ...newActivity, capacity: Number(e.target.value) })}
                  className="col-span-3"
                />
              </div>
              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">
                  Timing
                </Label>
                <div className="col-span-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <Select onValueChange={(value) => {
                    setNewTiming({...newTiming, startHour: value})
                    setNewActivity({...newActivity, timing: `${value}:${newTiming.startMinute || '00'} - ${newTiming.endHour || ''}:${newTiming.endMinute || ''}`})
                  }}>
                    <SelectTrigger className="w-16">
                      <SelectValue placeholder="HH" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({length: 24}, (_, i) => (
                        <SelectItem key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span>:</span>
                  <Select onValueChange={(value) => {
                    setNewTiming({...newTiming, startMinute: value})
                    setNewActivity({...newActivity, timing: `${newTiming.startHour || ''}:${value} - ${newTiming.endHour || ''}:${newTiming.endMinute || ''}`})
                  }}>
                    <SelectTrigger className="w-16">
                      <SelectValue placeholder="MM" />
                    </SelectTrigger>
                    <SelectContent>
                      {['00', '15', '30', '45'].map(min => (
                        <SelectItem key={min} value={min}>{min}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span className="mx-2">-</span>
                  <Select onValueChange={(value) => {
                    setNewTiming({...newTiming, endHour: value})
                    setNewActivity({...newActivity, timing: `${newTiming.startHour || ''}:${newTiming.startMinute || ''} - ${value}:${newTiming.endMinute || ''}`})
                  }}>
                    <SelectTrigger className="w-16">
                      <SelectValue placeholder="HH" />
                    </SelectTrigger>
                    <SelectContent>
                      {Array.from({length: 24}, (_, i) => (
                        <SelectItem key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <span>:</span>
                  <Select onValueChange={(value) => {
                    setNewTiming({...newTiming, endMinute: value})
                    setNewActivity({...newActivity, timing: `${newTiming.startHour || ''}:${newTiming.startMinute || ''} - ${newTiming.endHour || ''}:${value}`})
                  }}>
                    <SelectTrigger className="w-16">
                      <SelectValue placeholder="MM" />
                    </SelectTrigger>
                    <SelectContent>
                      {['00', '15', '30', '45'].map(min => (
                        <SelectItem key={min} value={min}>{min}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-4 items-center gap-4">
                <Label className="text-right">Weekdays</Label>
                <div className="col-span-3">
                  <div className="flex flex-wrap gap-2">
                    {weekDays.map((day) => (
                      <Badge
                        key={day}
                        variant={newActivity.weekdays.includes(day) ? "default" : "outline"}
                        className={`cursor-pointer transition-colors ${
                          newActivity.weekdays.includes(day)
                            ? "bg-green-600 hover:bg-green-700 text-white"
                            : "bg-gray-200 hover:bg-gray-300 text-gray-700"
                        }`}
                        onClick={() => handleWeekdayToggle(day)}
                      >
                        {day}
                      </Badge>
                    ))}
                  </div>
                  {newActivity.weekdays.length > 0 && (
                    <p className="text-xs text-muted-foreground mt-2">
                      Selected: {newActivity.weekdays.join(", ")}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-4 items-start gap-4">
                <Label className="text-right mt-2">Trainers*</Label>
                <div className="col-span-3 space-y-2">
                  {loadingTrainers ? (
                    <div className="flex items-center justify-center p-4 border rounded">
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      <span className="text-sm text-muted-foreground">Loading trainers...</span>
                    </div>
                  ) : !Array.isArray(trainers) || trainers.length === 0 ? (
                    <div className="flex items-center justify-center p-4 border rounded">
                      <span className="text-sm text-muted-foreground">No trainers available</span>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 max-h-32 overflow-y-auto border rounded p-2">
                      {trainers.map((trainer) => (
                        <div key={trainer.id} className="flex items-center space-x-2 p-2 hover:bg-muted/50 rounded">
                          <Checkbox
                            id={trainer.id}
                            checked={newActivity.trainer_ids.includes(trainer.id)}
                            onCheckedChange={(checked) => handleTrainerChange(trainer.id, checked as boolean)}
                          />
                          <Label htmlFor={trainer.id} className="text-sm flex-1 cursor-pointer">
                            <div className="flex flex-col">
                              <span className="font-medium">
                                {getTrainerName(trainer)}
                              </span>
                              {getTrainerSpecializations(trainer) && (
                                <span className="text-xs text-muted-foreground">
                                  {getTrainerSpecializations(trainer)}
                                </span>
                              )}
                              <span className="text-xs text-gray-400">
                                {trainer.employment_type} • {trainer.status}
                              </span>
                            </div>
                          </Label>
                        </div>
                      ))}
                    </div>
                  )}

                  {newActivity.trainer_ids.length > 0 && (
                    <div className="mt-2">
                      <Label className="text-xs text-muted-foreground">Selected Trainers:</Label>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {newActivity.trainer_ids.map((trainerId) => {
                          const trainer = trainers.find(t => t.id === trainerId);
                          return trainer ? (
                            <Badge key={trainerId} variant="secondary" className="text-xs">
                              {getTrainerName(trainer)}
                              {getTrainerSpecializations(trainer) && (
                                <span className="ml-1 text-muted-foreground">
                                  ({getTrainerSpecializations(trainer)})
                                </span>
                              )}
                            </Badge>
                          ) : null;
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleAddActivity}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={!newActivity.name || newActivity.trainer_ids.length === 0 || loadingTrainers}
              >
                Add Activity
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* NEW: Edit Activity Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Activity</DialogTitle>
            <DialogDescription>Update the activity details and trainer assignments.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-name" className="text-right">
                Name*
              </Label>
              <Input
                id="edit-name"
                value={editActivity.name}
                onChange={(e) => setEditActivity({ ...editActivity, name: e.target.value })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-description" className="text-right">
                Description
              </Label>
              <Textarea
                id="edit-description"
                value={editActivity.description}
                onChange={(e) => setEditActivity({ ...editActivity, description: e.target.value })}
                className="col-span-3"
              />
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="edit-capacity" className="text-right">
                Capacity
              </Label>
              <Input
                id="edit-capacity"
                type="number"
                value={editActivity.capacity}
                onChange={(e) => setEditActivity({ ...editActivity, capacity: Number(e.target.value) })}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">
                Timing
              </Label>
              <div className="col-span-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <Select value={editTiming.startHour} onValueChange={(value) => {
                  setEditTiming({...editTiming, startHour: value})
                  setEditActivity({...editActivity, timing: `${value}:${editTiming.startMinute || '00'} - ${editTiming.endHour || ''}:${editTiming.endMinute || ''}`})
                }}>
                  <SelectTrigger className="w-16">
                    <SelectValue placeholder="HH" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({length: 24}, (_, i) => (
                      <SelectItem key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span>:</span>
                <Select value={editTiming.startMinute} onValueChange={(value) => {
                  setEditTiming({...editTiming, startMinute: value})
                  setEditActivity({...editActivity, timing: `${editTiming.startHour || ''}:${value} - ${editTiming.endHour || ''}:${editTiming.endMinute || ''}`})
                }}>
                  <SelectTrigger className="w-16">
                    <SelectValue placeholder="MM" />
                  </SelectTrigger>
                  <SelectContent>
                    {['00', '15', '30', '45'].map(min => (
                      <SelectItem key={min} value={min}>{min}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span className="mx-2">-</span>
                <Select value={editTiming.endHour} onValueChange={(value) => {
                  setEditTiming({...editTiming, endHour: value})
                  setEditActivity({...editActivity, timing: `${editTiming.startHour || ''}:${editTiming.startMinute || ''} - ${value}:${editTiming.endMinute || ''}`})
                }}>
                  <SelectTrigger className="w-16">
                    <SelectValue placeholder="HH" />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({length: 24}, (_, i) => (
                      <SelectItem key={i} value={i.toString().padStart(2, '0')}>{i.toString().padStart(2, '0')}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <span>:</span>
                <Select value={editTiming.endMinute} onValueChange={(value) => {
                  setEditTiming({...editTiming, endMinute: value})
                  setEditActivity({...editActivity, timing: `${editTiming.startHour || ''}:${editTiming.startMinute || ''} - ${editTiming.endHour || ''}:${value}`})
                }}>
                  <SelectTrigger className="w-16">
                    <SelectValue placeholder="MM" />
                  </SelectTrigger>
                  <SelectContent>
                    {['00', '15', '30', '45'].map(min => (
                      <SelectItem key={min} value={min}>{min}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-4 items-center gap-4">
              <Label className="text-right">Weekdays</Label>
              <div className="col-span-3">
                <div className="flex flex-wrap gap-2">
                  {weekDays.map((day) => (
                    <Badge
                      key={day}
                      variant={editActivity.weekdays.includes(day) ? "default" : "outline"}
                      className={`cursor-pointer transition-colors ${
                        editActivity.weekdays.includes(day)
                          ? "bg-green-600 hover:bg-green-700 text-white"
                          : "bg-gray-200 hover:bg-gray-300 text-gray-700"
                      }`}
                      onClick={() => handleEditWeekdayToggle(day)}
                    >
                      {day}
                    </Badge>
                  ))}
                </div>
                {editActivity.weekdays.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-2">
                    Selected: {editActivity.weekdays.join(", ")}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-4 items-start gap-4">
              <Label className="text-right mt-2">Trainers*</Label>
              <div className="col-span-3 space-y-2">
                {loadingTrainers ? (
                  <div className="flex items-center justify-center p-4 border rounded">
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    <span className="text-sm text-muted-foreground">Loading trainers...</span>
                  </div>
                ) : !Array.isArray(trainers) || trainers.length === 0 ? (
                  <div className="flex items-center justify-center p-4 border rounded">
                    <span className="text-sm text-muted-foreground">No trainers available</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 max-h-32 overflow-y-auto border rounded p-2">
                    {trainers.map((trainer) => (
                      <div key={trainer.id} className="flex items-center space-x-2 p-2 hover:bg-muted/50 rounded">
                        <Checkbox
                          id={`edit-${trainer.id}`}
                          checked={editActivity.trainer_ids.includes(trainer.id)}
                          onCheckedChange={(checked) => handleEditTrainerChange(trainer.id, checked as boolean)}
                        />
                        <Label htmlFor={`edit-${trainer.id}`} className="text-sm flex-1 cursor-pointer">
                          <div className="flex flex-col">
                            <span className="font-medium">
                              {getTrainerName(trainer)}
                            </span>
                            {getTrainerSpecializations(trainer) && (
                              <span className="text-xs text-muted-foreground">
                                {getTrainerSpecializations(trainer)}
                              </span>
                            )}
                            <span className="text-xs text-gray-400">
                              {trainer.employment_type} • {trainer.status}
                            </span>
                          </div>
                        </Label>
                      </div>
                    ))}
                  </div>
                )}

                {editActivity.trainer_ids.length > 0 && (
                  <div className="mt-2">
                    <Label className="text-xs text-muted-foreground">Selected Trainers:</Label>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {editActivity.trainer_ids.map((trainerId) => {
                        const trainer = trainers.find(t => t.id === trainerId);
                        return trainer ? (
                          <Badge key={trainerId} variant="secondary" className="text-xs">
                            {getTrainerName(trainer)}
                            {getTrainerSpecializations(trainer) && (
                              <span className="ml-1 text-muted-foreground">
                                ({getTrainerSpecializations(trainer)})
                              </span>
                            )}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleEditActivity}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={!editActivity.name || editActivity.trainer_ids.length === 0 || loadingTrainers || updatingActivity}
            >
              {updatingActivity ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Updating...
                </>
              ) : (
                "Update Activity"
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Stats Cards */}
      <motion.div
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-4"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {[
          {
            title: "Total Activities",
            value: `${activities.length}/5`,
            icon: Activity,
            color: "text-blue-600",
          },
          {
            title: "Active Activities",
            value: activities.filter((a) => a?.is_active).length,
            icon: Activity,
            color: "text-green-600",
          },
          {
            title: "Total Capacity",
            value: activities.reduce((sum, a) => sum + (a?.capacity || 0), 0),
            icon: Users,
            color: "text-purple-600",
          },
          {
            title: "Avg. Capacity",
            value: Math.round(activities.reduce((sum, a) => sum + (a?.capacity || 0), 0) / activities.length || 0),
            icon: Users,
            color: "text-emerald-600",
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
                  suppressHydrationWarning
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
            placeholder="Search activities..."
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
            <SelectItem value="all">All Activities</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Activities Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Activities List</CardTitle>
            <CardDescription>Manage all activities with trainer assignments and notifications.</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingActivities ? (
              <div className="flex items-center justify-center p-8">
                <Loader2 className="h-6 w-6 animate-spin mr-2" />
                <span className="text-muted-foreground">Loading activities...</span>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-center">Activity</TableHead>
                    <TableHead className="text-center">Timing</TableHead>
                    <TableHead className="text-center">Weekdays</TableHead>
                    <TableHead className="text-center">Trainers</TableHead>
                    <TableHead className="text-center">Notifications</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {displayActivities.map((activity, index) => (
                    <motion.tr
                      key={activity.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.1 }}
                      className="hover:bg-muted/50"
                    >
                      <TableCell className="font-medium">
                        <div className="text-center">
                          <div className="font-medium">{activity?.name || "Unknown Activity"}</div>
                          <div className="text-sm text-muted-foreground">{activity?.description || "No description"}</div>
                          <div className="text-xs text-muted-foreground mt-1">
                            Capacity: {(participantsByActivity[activity.id] || 0)} / {activity?.capacity || 0}
                          </div>
                        </div>
                      </TableCell>

                      <TableCell>
                        <div className="flex items-center justify-center text-sm">
                          <Clock className="mr-1 h-3 w-3 text-muted-foreground" />
                          {activity?.timing || "Not specified"}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="grid grid-cols-3 gap-1 justify-items-center max-w-24 mx-auto">
                          {activity?.weekdays && activity.weekdays.length > 0 ? (
                            activity.weekdays.map((day) => (
                              <Badge key={day} variant="outline" className="text-xs px-1">
                                {day}
                              </Badge>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground col-span-3 text-center">No days set</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1 justify-center">
                          {(activity?.trainer_ids || []).slice(0, 2).map((trainerId) => {
                            const trainer = trainers.find(t => t.id === trainerId);
                            return trainer ? (
                              <Badge key={trainerId} variant="outline" className="text-xs">
                                {getTrainerName(trainer)}
                              </Badge>
                            ) : (
                              <Badge key={trainerId} variant="outline" className="text-xs">
                                Unknown Trainer
                              </Badge>
                            );
                          })}
                          {(activity?.trainer_ids?.length || 0) > 2 && (
                            <Badge variant="outline" className="text-xs">
                              +{(activity?.trainer_ids?.length || 0) - 2}
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1 justify-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedActivity(activity)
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
                              setSelectedActivity(activity)
                              setNotificationType("custom")
                              setIsNotificationDialogOpen(true)
                            }}
                          >
                            <Bell className="h-3 w-3 mr-1" />
                            Custom
                          </Button>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex justify-center">
                          <Badge variant={activity?.is_active ? "default" : "secondary"}>
                            {activity?.is_active ? "Active" : "Inactive"}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => openEditDialog(activity)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Users className="mr-2 h-4 w-4" />
                              View Participants
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleToggleStatus(activity.id)}
                              className={activity.is_active ? "text-yellow-600" : "text-green-600"}
                            >
                              {activity.is_active ? (
                                <>
                                  <Clock className="mr-2 h-4 w-4" />
                                  Set Inactive
                                </>
                              ) : (
                                <>
                                  <Clock className="mr-2 h-4 w-4" />
                                  Set Active
                                </>
                              )}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleDeleteActivity(activity.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </motion.tr>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </motion.div>

      {/* Send Notification Dialog */}
      <Dialog open={isNotificationDialogOpen} onOpenChange={setIsNotificationDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-5 w-5 text-blue-600" />
              Send Activity Notification
            </DialogTitle>
            <DialogDescription>
              Send {notificationType === "custom" ? "custom" : "standard"} notification for "{selectedActivity?.name}"
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {notificationType === "custom" && (
              <div>
                <Label htmlFor="custom-message">Custom Message</Label>
                <Textarea
                  id="custom-message"
                  placeholder="Enter your custom message..."
                  value={customMessage}
                  onChange={(e) => setCustomMessage(e.target.value)}
                  rows={4}
                />
              </div>
            )}
            <div className="bg-muted p-3 rounded-lg">
              <p className="text-sm font-medium mb-2">Activity Details:</p>
              <div className="space-y-1 text-sm">
                <p>
                  <strong>Name:</strong> {selectedActivity?.name || "Unknown"}
                </p>
                <p>
                  <strong>Timing:</strong> {selectedActivity?.timing || "Not specified"}
                </p>
                <p>
                  <strong>Capacity:</strong> {selectedActivity?.capacity || 0}
                </p>
                <p>
                  <strong>Trainers:</strong> {
                    selectedActivity?.trainer_ids ?
                      getTrainerNamesFromIds(selectedActivity.trainer_ids).join(", ") :
                      "No trainers assigned"
                  }
                </p>
              </div>
            </div>
            <div className="bg-blue-50 p-3 rounded-lg">
              <p className="text-sm text-blue-800">
                {notificationType === "custom"
                  ? "This will send your custom message to all gym members."
                  : "This will send a standard activity notification to all gym members."}
              </p>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setIsNotificationDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleSendNotification}
              className="bg-blue-600 hover:bg-blue-700"
              disabled={notificationType === "custom" && !customMessage.trim()}
            >
              Send Notification
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  )
}
