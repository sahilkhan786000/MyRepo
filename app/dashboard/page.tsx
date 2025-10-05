// "use client"

// import { useState, useEffect, useMemo } from "react"
// import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
// import { Button } from "@/components/ui/button"
// import { Badge } from "@/components/ui/badge"
// import { Avatar, AvatarFallback } from "@/components/ui/avatar"
// import { Progress } from "@/components/ui/progress"
// import {
//   Dialog,
//   DialogContent,
//   DialogDescription,
//   DialogHeader,
//   DialogTitle,
//   DialogTrigger,
// } from "@/components/ui/dialog"
// import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
// import {
//   UserCheck,
//   Clock,
//   Bell,
//   CheckCircle2,
//   AlertTriangle,
//   LogOut,
//   Building,
//   TrendingUp,
//   IndianRupee,
// } from "lucide-react"
// import { motion } from "framer-motion"
// import { toast } from "sonner"
// import Link from "next/link"
// import { useCheckInStore, useTrainerStore, usePaymentStore, usePTLogStore, useMemberStore } from "@/lib/store"

// export default function DashboardPage() {
//   const [isCheckInDialogOpen, setIsCheckInDialogOpen] = useState(false)
//   const [loading, setLoading] = useState(false)
//   const [mounted, setMounted] = useState(false)

//   // Store hooks
//   const { checkIns, getTodayCheckIns, getCurrentlyPresent, checkOut } = useCheckInStore()
//   const { trainers, checkOutTrainer, fetchTrainers } = useTrainerStore()
//   const { setPayments: setStorePayments, getMonthlyRevenue, getPendingAmount } = usePaymentStore()
//   const payments = usePaymentStore((s) => s.payments)
//   const { getTotalPTAmount } = usePTLogStore()
//   const { members, checkOutMember, fetchMembers } = useMemberStore()

//   useEffect(() => {
//     const loadData = async () => {
//       try {
//         await fetchTrainers()
//       } catch (error) {
//         console.error('Failed to fetch trainers:', error)
//         toast.error('Failed to load trainers')
//       }

//       try {
//         await fetchMembers()
//       } catch (error) {
//         console.error('Failed to fetch members:', error)
//         toast.error('Failed to load members')
//       }

//       // Also load payments into the store so stats can compute
//       try {
//         const resp = await fetch('/api/payments', { method: 'GET', headers: { 'Content-Type': 'application/json' } })
//         if (resp.ok) {
//           const result = await resp.json()
//           const paymentsData = result.data || result.payments || result || []
//           setStorePayments(paymentsData)
//         }
//       } catch (e) {
//         console.warn('Failed to fetch payments for dashboard stats')
//       }

//       // Load latest payments per member to compute derived status similar to Members page
//       try {
//         await fetch('/api/members/latest-payments', { method: 'GET' })
//       } catch (e) {
//         // Non-fatal
//       }
//     }

//     loadData()
//   }, [fetchTrainers, fetchMembers, setStorePayments])

//   // Mark as mounted to avoid SSR/CSR hydration mismatches for values coming from client-only sources
//   useEffect(() => {
//     setMounted(true)
//   }, [])


//   // Computed values
//   // Build a map of latest payments for quick lookup
//   const latestPaymentsMap = useMemo(() => {
//     // This dashboard file doesn't store the API result; instead, we compute derived status from payments already loaded when possible
//     // But we didn't store latest-payments response; fall back to payments list to approximate latest per member by due_date
//     try {
//       const byMember: Record<string, any> = {}
//       const all: any[] = payments || []
//       for (const p of all) {
//         const key = (p.member_phone ?? p.mobile_number ?? p.member_id ?? p.member_uuid ?? '').toString()
//         if (!key) continue
//         const existing = byMember[key]
//         const thisDate = new Date(p.due_date || p.expiry_date || p.package_end_date || p.transaction_date || p.created_at || 0).getTime()
//         const prevDate = existing ? new Date(existing.due_date || existing.expiry_date || existing.package_end_date || existing.transaction_date || existing.created_at || 0).getTime() : -Infinity
//         if (!existing || thisDate > prevDate) byMember[key] = p
//       }
//       return byMember
//     } catch {
//       return {}
//     }
//   }, [payments])

//   const withDerivedStatus = useMemo(() => {
//     const today = new Date(); today.setHours(0,0,0,0)
//     return members.map((m: any) => {
//       const keyPhone = (m.phone ?? '').toString()
//       const keyId = (m.id ?? '').toString()
//       const lp = latestPaymentsMap[keyPhone] || latestPaymentsMap[keyId]
//       let derived: string | undefined
//       if (lp && (lp.due_date || lp.expiry_date || lp.package_end_date)) {
//         const due = new Date(lp.due_date || lp.expiry_date || lp.package_end_date); due.setHours(0,0,0,0)
//         if (lp.direction === 'debit' || lp.mark === true) derived = 'done'
//         else if (today.getTime() === due.getTime()) derived = 'complete'
//         else if (today < due) derived = 'active'
//         else derived = 'pending'
//       }
//       return { ...m, derivedStatus: (derived ?? (m.status ?? '')).toString().toLowerCase() }
//     })
//   }, [members, latestPaymentsMap])

//   // Members currently checked in (using is_active) but exclude those with derived status 'done'
//   const membersCheckedIn = withDerivedStatus.filter((m: any) => m.is_active && m.derivedStatus !== 'done')
//   // For current capacity, reflect members in gym
//   const currentlyPresent = membersCheckedIn
//   const trainersOnDuty = trainers.filter((trainer) => trainer.is_on_duty)
//   const upcomingExpirations = members
//     .filter((member) => {
//       if (!member.package_end_date) return false
//       const expiryDate = new Date(member.package_end_date)
//       const today = new Date()
//       const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
//       return daysLeft <= 30 && daysLeft > 0
//     })
//     .slice(0, 5)

//   const monthlyRevenue = getMonthlyRevenue() + getTotalPTAmount({ status: "Active" })
//   const pendingPayments = getPendingAmount()
//   // Consistent currency formatting (server and client)
//   const formatINR = (n: number) =>
//     `₹${Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
//   // Render stable text on SSR and first client render to avoid hydration mismatch
//   const displayMonthlyRevenue = mounted ? formatINR(monthlyRevenue) : formatINR(0)
//   const displayPendingPayments = mounted ? formatINR(pendingPayments) : formatINR(0)
//   // Helper: get latest known membership end date for a member from payments or member fields
//   const getLatestEndDate = (member: any): Date | null => {
//     // Prefer member.package_end_date if present
//     if (member.package_end_date) return new Date(member.package_end_date)
//     // Try match payments by phone or member_id and use the latest due_date/expiry
//     const related = payments.filter((p: any) => {
//       const phone = (p.member_phone ?? p.mobile_number ?? "").toString()
//       const pid = p.member_id ?? p.member_uuid
//       return (phone && phone === member.phone) || (pid && pid === member.id)
//     })
//     if (!related.length) return null
//     const latest = related
//       .map((p: any) => p.due_date || p.expiry_date || p.package_end_date)
//       .filter(Boolean)
//       .map((d: string) => new Date(d))
//       .sort((a: Date, b: Date) => b.getTime() - a.getTime())[0]
//     return latest || null
//   }

//   // Active Members: ONLY derived status === 'active'
//   const activeMembers = withDerivedStatus.filter((m: any) => m.derivedStatus === 'active').length

//   const handleMemberCheckout = async (memberId: string) => {
//     try {
//       await checkOutMember(memberId)
//       toast.success("Member checked out successfully!")
//     } catch (e: any) {
//       toast.error(e.message || "Failed to checkout member")
//     }
//   }

//   const handleTrainerCheckout = (trainerId: string) => {
//     checkOutTrainer(trainerId)
//     toast.success("Trainer checked out successfully!")
//   }

//   const handleSendExpirationNotifications = async () => {
//     setLoading(true)
//     try {
//       // Simulate API call
//       await new Promise((resolve) => setTimeout(resolve, 1000))
//       toast.success(`Expiry notifications sent to ${upcomingExpirations.length} members! 📧`)
//     } catch (error) {
//       toast.error("Failed to send notifications")
//     } finally {
//       setLoading(false)
//     }
//   }

//   const getCapacityColor = () => {
//     const percentage = (currentlyPresent.length / 50) * 100
//     if (percentage >= 90) return "text-red-600"
//     if (percentage >= 70) return "text-yellow-600"
//     return "text-green-600"
//   }

//   const containerVariants = {
//     hidden: { opacity: 0 },
//     visible: {
//       opacity: 1,
//       transition: {
//         staggerChildren: 0.1,
//       },
//     },
//   }

//   const itemVariants = {
//     hidden: { opacity: 0, y: 20 },
//     visible: {
//       opacity: 1,
//       y: 0,
//       transition: {
//         duration: 0.5,
//       },
//     },
//   }

//   return (
//     <motion.div
//       className="flex-1 space-y-4 p-4 md:p-8 pt-6"
//       initial={{ opacity: 0 }}
//       animate={{ opacity: 1 }}
//       transition={{ duration: 0.5 }}
//     >
//       {/* Header */}
//       <motion.div
//         className="flex items-center justify-between"
//         initial={{ opacity: 0, y: -20 }}
//         animate={{ opacity: 1, y: 0 }}
//         transition={{ duration: 0.5 }}
//       >
//         <div>
//           <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
//           <p className="text-muted-foreground">Welcome back! Here's what's happening at your gym today.</p>
//         </div>
//         <div className="flex items-center gap-2">
//           <Button
//             onClick={handleSendExpirationNotifications}
//             disabled={loading}
//             className="bg-orange-600 hover:bg-orange-700"
//           >
//             <Bell className="mr-2 h-4 w-4" />
//             {loading ? "Sending..." : "Send Expiry Alerts"}
//           </Button>
//         </div>
//       </motion.div>

//       {/* Quick Stats - Clickable Cards (Removed Total Members) */}
//       <motion.div
//         className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
//         variants={containerVariants}
//         initial="hidden"
//         animate="visible"
//       >
//         {[
//           {
//             title: "Active Members",
//             value: activeMembers,
//             icon: UserCheck,
//             color: "text-green-600",
//             href: "/dashboard/members",
//             filter: "active",
//           },
//           {
//             title: "Monthly Revenue (Membership + PT)",
//             value: displayMonthlyRevenue,
//             icon: IndianRupee,
//             color: "text-emerald-600",
//             href: "/dashboard/payments",
//             filter: "paid",
//           },
//           {
//             title: "Pending Payments",
//             value: displayPendingPayments,
//             icon: AlertTriangle,
//             color: "text-red-600",
//             href: "/dashboard/payments",
//             filter: "pending",
//           },
//         ].map((stat, index) => (
//           <motion.div key={stat.title} variants={itemVariants}>
//             <Link href={stat.href}>
//               <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:scale-105">
//                 <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
//                   <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
//                   <stat.icon className={`h-4 w-4 ${stat.color}`} />
//                 </CardHeader>
//                 <CardContent>
//                   <motion.div
//                     className="text-2xl font-bold"
//                     suppressHydrationWarning
//                     initial={{ scale: 0 }}
//                     animate={{ scale: 1 }}
//                     transition={{ type: "spring", stiffness: 100, delay: index * 0.1 }}
//                   >
//                     {stat.value}
//                   </motion.div>
//                 </CardContent>
//               </Card>
//             </Link>
//           </motion.div>
//         ))}
//       </motion.div>

//       {/* Today's Overview */}
//       <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
//         {/* Today's Check-ins - Expandable */}
//         <motion.div
//           initial={{ opacity: 0, x: -20 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.5, delay: 0.4 }}
//         >
//           <Card>
//             <CardHeader>
//               <CardTitle className="flex items-center justify-between">
//                 <div className="flex items-center gap-2">
//                   <CheckCircle2 className="h-5 w-5 text-green-600" />
//                   Today's Check-ins
//                 </div>
//                 <Dialog open={isCheckInDialogOpen} onOpenChange={setIsCheckInDialogOpen}>
//                   <DialogTrigger asChild>
//                     <Button variant="outline" size="sm">
//                       View All ({membersCheckedIn.length})
//                     </Button>
//                   </DialogTrigger>
//                   <DialogContent className="sm:max-w-[800px]">
//                     <DialogHeader>
//                       <DialogTitle>All Check-ins Today</DialogTitle>
//                       <DialogDescription>Members currently checked in.</DialogDescription>
//                     </DialogHeader>
//                     <div className="max-h-[400px] overflow-y-auto">
//                       <Table>
//                         <TableHeader>
//                           <TableRow>
//                             <TableHead>Name</TableHead>
//                             <TableHead>Status</TableHead>
//                             <TableHead>Action</TableHead>
//                           </TableRow>
//                         </TableHeader>
//                         <TableBody>
//                           {membersCheckedIn.map((member: any) => (
//                             <TableRow key={member.id}>
//                               <TableCell className="font-medium">{member.first_name}</TableCell>
//                               <TableCell>
//                                 <Badge variant="default">Checked In</Badge>
//                               </TableCell>
//                               <TableCell>
//                                 <Button size="sm" variant="outline" onClick={() => handleMemberCheckout(member.id)}>
//                                   <LogOut className="h-3 w-3 mr-1" />
//                                   Checkout
//                                 </Button>
//                               </TableCell>
//                             </TableRow>
//                           ))}
//                         </TableBody>
//                       </Table>
//                     </div>
//                   </DialogContent>
//                 </Dialog>
//               </CardTitle>
//               <CardDescription>Currently in gym: {membersCheckedIn.length}</CardDescription>
//             </CardHeader>
//             <CardContent>
//               <div className="text-3xl font-bold text-green-600 mb-4">{membersCheckedIn.length}</div>
//               <div className="space-y-2">
//                 <div className="text-sm text-muted-foreground">Recent check-ins:</div>
//                 {membersCheckedIn.slice(0, 3).map((m: any) => (
//                   <div key={m.id} className="flex items-center justify-between text-sm">
//                     <span>{m.first_name}</span>
//                     <span className="text-muted-foreground">Checked In</span>
//                   </div>
//                 ))}
//               </div>
//             </CardContent>
//           </Card>
//         </motion.div>

//         {/* Current Capacity */}
//         <motion.div
//           initial={{ opacity: 0, y: 20 }}
//           animate={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.5, delay: 0.5 }}
//         >
//           <Card>
//             <CardHeader>
//               <CardTitle className="flex items-center gap-2">
//                 <Building className="h-5 w-5 text-blue-600" />
//                 Current Capacity
//               </CardTitle>
//               <CardDescription>Real-time gym occupancy</CardDescription>
//             </CardHeader>
//             <CardContent>
//               <div className={`text-3xl font-bold mb-2 ${getCapacityColor()}`}>{currentlyPresent.length}/50</div>
//               <Progress value={(currentlyPresent.length / 50) * 100} className="mb-2" />
//               <div className="text-sm text-muted-foreground">
//                 {Math.round((currentlyPresent.length / 50) * 100)}% occupied
//               </div>
//             </CardContent>
//           </Card>
//         </motion.div>

//         {/* Trainers on Duty - With Check-in Time & Checkout Option */}
//         <motion.div
//           initial={{ opacity: 0, x: 20 }}
//           animate={{ opacity: 1, x: 0 }}
//           transition={{ duration: 0.5, delay: 0.6 }}
//         >
//           <Card>
//             <CardHeader>
//               <CardTitle className="flex items-center gap-2">
//                 <UserCheck className="h-5 w-5 text-purple-600" />
//                 Trainers on Duty
//               </CardTitle>
//               <CardDescription>Currently available trainers</CardDescription>
//             </CardHeader>
//             <CardContent>
//               <div className="text-3xl font-bold text-purple-600 mb-4">{trainersOnDuty.length}</div>
//               <div className="space-y-3">
//                 {trainersOnDuty.map((trainer) => (
//                   <div key={trainer.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
//                     <div className="flex items-center gap-2">
//                       <Avatar className="h-6 w-6">
//                         <AvatarFallback className="text-xs">
//                           {trainer.first_name
//                             .split(" ")
//                             .map((n) => n[0])
//                             .join("")}
//                         </AvatarFallback>
//                       </Avatar>
//                       <div>
//                         <div className="text-sm font-medium">{trainer.first_name}</div>
//                         <div className="text-xs text-muted-foreground flex items-center gap-1">
//                           <Clock className="h-3 w-3" />
//                           In: {trainer.check_in_time}
//                         </div>
//                       </div>
//                     </div>
//                     <Button
//                       size="sm"
//                       variant="outline"
//                       onClick={() => handleTrainerCheckout(trainer.id)}
//                       className="text-xs"
//                     >
//                       <LogOut className="h-3 w-3 mr-1" />
//                       Checkout
//                     </Button>
//                   </div>
//                 ))}
//               </div>
//             </CardContent>
//           </Card>
//         </motion.div>
//       </div>

//       {/* Upcoming Membership Expirations */}
//       {upcomingExpirations.length > 0 && (
//         <motion.div
//           initial={{ opacity: 0, y: 20 }}
//           animate={{ opacity: 1, y: 0 }}
//           transition={{ duration: 0.5, delay: 0.7 }}
//         >
//           <Card>
//             <CardHeader>
//               <CardTitle className="flex items-center justify-between">
//                 <div className="flex items-center gap-2">
//                   <AlertTriangle className="h-5 w-5 text-red-600" />
//                   Upcoming Membership Expirations
//                 </div>
//                 <Button
//                   size="sm"
//                   onClick={handleSendExpirationNotifications}
//                   disabled={loading}
//                   className="bg-red-600 hover:bg-red-700"
//                 >
//                   <Bell className="h-3 w-3 mr-1" />
//                   Send Alerts
//                 </Button>
//               </CardTitle>
//               <CardDescription>Members whose memberships expire within 30 days</CardDescription>
//             </CardHeader>
//             <CardContent>
//               <div className="grid gap-3 md:grid-cols-3">
//                 {upcomingExpirations.map((member) => {
//                   const expiryDate = new Date(member.package_end_date!)
//                   const today = new Date()
//                   const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))

//                   return (
//                     <div key={member.id} className="p-3 rounded-lg border bg-red-50 border-red-200">
//                       <div className="flex items-center justify-between">
//                         <div>
//                           <div className="font-medium text-sm">{member.first_name}</div>
//                           <div className="text-xs text-muted-foreground">
//                             Expires: {expiryDate.toLocaleDateString()}
//                           </div>
//                         </div>
//                         <Badge variant="destructive" className="text-xs">
//                           {daysLeft} days
//                         </Badge>
//                       </div>
//                     </div>
//                   )
//                 })}
//               </div>
//             </CardContent>
//           </Card>
//         </motion.div>
//       )}
//     </motion.div>
//   )
// }


"use client"

import { useState, useEffect, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Progress } from "@/components/ui/progress"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  UserCheck,
  Clock,
  Bell,
  CheckCircle2,
  AlertTriangle,
  LogOut,
  Building,
  TrendingUp,
  IndianRupee,
} from "lucide-react"
import { motion } from "framer-motion"
import { toast } from "sonner"
import Link from "next/link"
import { useCheckInStore, useTrainerStore, usePaymentStore, usePTLogStore, useMemberStore } from "@/lib/store"

export default function DashboardPage() {
  const [isCheckInDialogOpen, setIsCheckInDialogOpen] = useState(false)
  const [loading, setLoading] = useState(false)
  const [mounted, setMounted] = useState(false)

  const [todayAttendance, setTodayAttendance] = useState<any[]>([])

  // Store hooks
  const { getTodayCheckIns } = useCheckInStore()
  const { trainers, checkOutTrainer, fetchTrainers } = useTrainerStore()
  const { setPayments: setStorePayments, getMonthlyRevenue, getPendingAmount } = usePaymentStore()
  const payments = usePaymentStore((s) => s.payments)
  const { getTotalPTAmount } = usePTLogStore()
  const { members, fetchMembers } = useMemberStore()

  // Fetch trainers, members, payments, and attendance
  useEffect(() => {
    const loadData = async () => {
      try {
        await fetchTrainers()
      } catch (error) {
        console.error("Failed to fetch trainers:", error)
        toast.error("Failed to load trainers")
      }

      try {
        await fetchMembers()
      } catch (error) {
        console.error("Failed to fetch members:", error)
        toast.error("Failed to load members")
      }

      try {
        const resp = await fetch("/api/payments", { method: "GET", headers: { "Content-Type": "application/json" } })
        if (resp.ok) {
          const result = await resp.json()
          const paymentsData = result.data || result.payments || result || []
          setStorePayments(paymentsData)
        }
      } catch (e) {
        console.warn("Failed to fetch payments for dashboard stats")
      }
    }

    loadData()
  }, [fetchTrainers, fetchMembers, setStorePayments])

  // Fetch today's attendance
  useEffect(() => {
    const fetchTodayAttendance = async () => {
      try {
        const today = new Date().toISOString().split("T")[0]
        const resp = await fetch(`/api/attendance?date=${today}`)
        if (resp.ok) {
          const { data } = await resp.json()
          const currentlyCheckedIn = data.filter((a: any) => !a.check_out_datetime)
          setTodayAttendance(currentlyCheckedIn)
        } else {
          console.error("Failed to fetch attendance")
        }
      } catch (e) {
        console.error("Error fetching attendance:", e)
      }
    }

    fetchTodayAttendance()
  }, [])

  useEffect(() => {
    setMounted(true)
  }, [])

  const latestPaymentsMap = useMemo(() => {
    try {
      const byMember: Record<string, any> = {}
      const all: any[] = payments || []
      for (const p of all) {
        const key = (p.member_phone ?? p.mobile_number ?? p.member_id ?? p.member_uuid ?? "").toString()
        if (!key) continue
        const existing = byMember[key]
        const thisDate = new Date(p.due_date || p.expiry_date || p.package_end_date || p.transaction_date || p.created_at || 0).getTime()
        const prevDate = existing ? new Date(existing.due_date || existing.expiry_date || existing.package_end_date || existing.transaction_date || existing.created_at || 0).getTime() : -Infinity
        if (!existing || thisDate > prevDate) byMember[key] = p
      }
      return byMember
    } catch {
      return {}
    }
  }, [payments])

  const withDerivedStatus = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return members.map((m: any) => {
      const keyPhone = (m.phone ?? "").toString()
      const keyId = (m.id ?? "").toString()
      const lp = latestPaymentsMap[keyPhone] || latestPaymentsMap[keyId]
      let derived: string | undefined
      if (lp && (lp.due_date || lp.expiry_date || lp.package_end_date)) {
        const due = new Date(lp.due_date || lp.expiry_date || lp.package_end_date)
        due.setHours(0, 0, 0, 0)
        if (lp.direction === "debit" || lp.mark === true) derived = "done"
        else if (today.getTime() === due.getTime()) derived = "complete"
        else if (today < due) derived = "active"
        else derived = "pending"
      }
      return { ...m, derivedStatus: (derived ?? (m.status ?? "")).toString().toLowerCase() }
    })
  }, [members, latestPaymentsMap])

  const currentlyPresent = todayAttendance
  const trainersOnDuty = trainers.filter((trainer) => trainer.is_on_duty)

  const upcomingExpirations = members
    .filter((member) => {
      if (!member.package_end_date) return false
      const expiryDate = new Date(member.package_end_date)
      const today = new Date()
      const daysLeft = Math.ceil((expiryDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
      return daysLeft <= 30 && daysLeft > 0
    })
    .slice(0, 5)

  const monthlyRevenue = getMonthlyRevenue() + getTotalPTAmount({ status: "Active" })
  const pendingPayments = getPendingAmount()

  const formatINR = (n: number) =>
    `₹${Number(n || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  const displayMonthlyRevenue = mounted ? formatINR(monthlyRevenue) : formatINR(0)
  const displayPendingPayments = mounted ? formatINR(pendingPayments) : formatINR(0)

  const activeMembers = withDerivedStatus.filter((m: any) => m.derivedStatus === "active").length

  const handleMemberCheckout = async (memberId: string) => {
    try {
      // Call your API to checkout member
      await fetch(`/api/attendance/checkout/${memberId}`, { method: "POST" })
      toast.success("Member checked out successfully!")
      setTodayAttendance(todayAttendance.filter((att) => att.member_id !== memberId))
    } catch (e: any) {
      toast.error(e.message || "Failed to checkout member")
    }
  }

  const handleTrainerCheckout = (trainerId: string) => {
    checkOutTrainer(trainerId)
    toast.success("Trainer checked out successfully!")
  }

  const handleSendExpirationNotifications = async () => {
    setLoading(true)
    try {
      await new Promise((resolve) => setTimeout(resolve, 1000))
      toast.success(`Expiry notifications sent to ${upcomingExpirations.length} members! 📧`)
    } catch (error) {
      toast.error("Failed to send notifications")
    } finally {
      setLoading(false)
    }
  }

  const getCapacityColor = () => {
    const percentage = (currentlyPresent.length / 50) * 100
    if (percentage >= 90) return "text-red-600"
    if (percentage >= 70) return "text-yellow-600"
    return "text-green-600"
  }

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.1 },
    },
  }

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  }

  return (
    <motion.div className="flex-1 space-y-4 p-4 md:p-8 pt-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.5 }}>
      {/* Header */}
      <motion.div className="flex items-center justify-between" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Welcome back! Here's what's happening at your gym today.</p>
        </div>
        <div className="flex items-center gap-2">
          <Button onClick={handleSendExpirationNotifications} disabled={loading} className="bg-orange-600 hover:bg-orange-700">
            <Bell className="mr-2 h-4 w-4" />
            {loading ? "Sending..." : "Send Expiry Alerts"}
          </Button>
        </div>
      </motion.div>

      {/* Quick Stats */}
      <motion.div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3" variants={containerVariants} initial="hidden" animate="visible">
        {[
          { title: "Active Members", value: activeMembers, icon: UserCheck, color: "text-green-600", href: "/dashboard/members", filter: "active" },
          { title: "Monthly Revenue (Membership + PT)", value: displayMonthlyRevenue, icon: IndianRupee, color: "text-emerald-600", href: "/dashboard/payments", filter: "paid" },
          { title: "Pending Payments", value: displayPendingPayments, icon: AlertTriangle, color: "text-red-600", href: "/dashboard/payments", filter: "pending" },
        ].map((stat, index) => (
          <motion.div key={stat.title} variants={itemVariants}>
            <Link href={stat.href}>
              <Card className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:scale-105">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                  <stat.icon className={`h-4 w-4 ${stat.color}`} />
                </CardHeader>
                <CardContent>
                  <motion.div className="text-2xl font-bold" suppressHydrationWarning initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 100, delay: index * 0.1 }}>
                    {stat.value}
                  </motion.div>
                </CardContent>
              </Card>
            </Link>
          </motion.div>
        ))}
      </motion.div>

      {/* Today's Check-ins */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.4 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  Today's Check-ins
                </div>
                <Dialog open={isCheckInDialogOpen} onOpenChange={setIsCheckInDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" size="sm">
                      View All ({todayAttendance.length})
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[800px]">
                    <DialogHeader>
                      <DialogTitle>All Check-ins Today</DialogTitle>
                      <DialogDescription>Members currently checked in.</DialogDescription>
                    </DialogHeader>
                    <div className="max-h-[400px] overflow-y-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead>Action</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {todayAttendance.map((attendance: any) => (
                            <TableRow key={attendance.id}>
                              <TableCell className="font-medium">
                                {attendance.members?.first_name} {attendance.members?.last_name}
                              </TableCell>
                              <TableCell>
                                <Badge variant="default">
                                  Checked In at {new Date(attendance.check_in_datetime).toLocaleTimeString()}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Button size="sm" variant="outline" onClick={() => handleMemberCheckout(attendance.member_id)}>
                                  <LogOut className="h-3 w-3 mr-1" />
                                  Checkout
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
              <CardDescription>Currently in gym: {todayAttendance.length}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600 mb-4">{todayAttendance.length}</div>
              <div className="space-y-2">
                <div className="text-sm text-muted-foreground">Recent check-ins:</div>
                {todayAttendance.slice(0, 3).map((attendance: any) => (
                  <div key={attendance.id} className="flex items-center justify-between text-sm">
                    <span>{attendance.members?.first_name} {attendance.members?.last_name}</span>
                    <span className="text-muted-foreground">Checked In</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Current Capacity */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.5 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5 text-blue-600" />
                Current Capacity
              </CardTitle>
              <CardDescription>Real-time gym occupancy</CardDescription>
            </CardHeader>
            <CardContent>
              <div className={`text-3xl font-bold mb-2 ${getCapacityColor()}`}>{currentlyPresent.length}/50</div>
              <Progress value={(currentlyPresent.length / 50) * 100} className="mb-2" />
              <div className="text-sm text-muted-foreground">
                {Math.round((currentlyPresent.length / 50) * 100)}% occupied
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Trainers on Duty */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, delay: 0.6 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <UserCheck className="h-5 w-5 text-purple-600" />
                Trainers on Duty
              </CardTitle>
              <CardDescription>Currently available trainers</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-600 mb-4">{trainersOnDuty.length}</div>
              <div className="space-y-3">
                {trainersOnDuty.map((trainer) => (
                  <div key={trainer.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6">
                        <AvatarFallback className="text-xs">
                          {trainer.first_name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="text-sm font-medium">{trainer.first_name}</div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          In: {trainer.check_in_time}
                        </div>
                      </div>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => handleTrainerCheckout(trainer.id)} className="text-xs">
                      <LogOut className="h-3 w-3 mr-1" />
                      Checkout
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Upcoming Membership Expirations */}
      {upcomingExpirations.length > 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.7 }}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  Upcoming Membership Expirations
                </div>
                <Button size="sm" onClick={handleSendExpirationNotifications} disabled={loading} className="bg-red-600 hover:bg-red-700">
                  <Bell className="h-3 w-3 mr-1" />
                 
                  Send Alerts
                </Button>
              </CardTitle>
              <CardDescription>
                Members whose packages expire within 30 days
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {upcomingExpirations.map((member) => (
                  <div key={member.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/20">
                    <div>
                      <div className="text-sm font-medium">
                        {member.first_name} {member.last_name}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Expiry:{" "}
                        {new Date(member.package_end_date).toLocaleDateString("en-IN", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                    </div>
                    <Badge variant="destructive" className="text-xs">
                      Expiring
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>
      )}
    </motion.div>
  )
}
