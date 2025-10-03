"use client";

import { useState, useEffect, useMemo } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  DollarSign,
  Calendar,
  Activity,
  Plus,
  UserCheck,
  Search,
  MoreHorizontal,
  Eye,
  Edit,
  Trash2,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { motion } from "framer-motion";

// ===== Type Definitions =====
interface TrainerSession {
  id: string;
  trainer_name: string;
  session_fee: number;
  phone: string;
  session_date: string;
  trainer_id: string;
  member_id: string;
  member_name: string;
  member_phone: string;
}

interface TrainerSessionsAPI {
  data: {
    count: number;
    sessions: TrainerSession[];
  };
}

interface PersonalTrainer {
  id: string;
  trainer_name: string;
  total_pt_amount: number;
  amount_paid: number;
  balance_amount: number;
  pt_start_date: string;
  pt_end_date: string;
  govt_id_attachment: string | null;
  owner_id: string;
  created_at: string;
}

interface NewTrainer {
  trainerName: string;
  totalPTAmount: number;
  amountPaid: number;
  balanceAmount: number;
  ptStartDate: string;
  ptEndDate: string;
}

// ===== Main Component =====
export default function ReportsPage() {
  // Initialize Supabase client and router
  const supabase = createClientComponentClient();
  const router = useRouter();

  // ------ State Management ------
  const [trainerSessions, setTrainerSessions] =
    useState<TrainerSessionsAPI | null>(null);
  const [trainers, setTrainers] = useState<PersonalTrainer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [timePeriod, setTimePeriod] = useState("monthly");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [viewTrainer, setViewTrainer] = useState<PersonalTrainer | null>(null);
  const [editTrainer, setEditTrainer] = useState<PersonalTrainer | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formData, setFormData] = useState<NewTrainer>({
    trainerName: "",
    totalPTAmount: 0,
    amountPaid: 0,
    balanceAmount: 0,
    ptStartDate: "",
    ptEndDate: "",
  });

  // ------ Authentication Check ------
  useEffect(() => {
    const checkSession = async () => {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) {
          setErrorMessage("Please log in to access this page.");
          router.push("/login");
        } else {
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error("Authentication check error:", error);
        setErrorMessage("An error occurred while checking authentication.");
        router.push("/login");
      }
    };
    checkSession();
  }, [router, supabase]);

  // ------ Fetch Trainer Sessions ------
  useEffect(() => {
    if (!isAuthenticated) return;

    const fetchSessions = async () => {
      try {
        setIsLoading(true);
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) throw new Error("No active session");
        const res = await fetch("/api/trainers_dash", {
          headers: {
            Authorization: `Bearer ${session.access_token}`,
          },
        });
        if (!res.ok) throw new Error("Failed to fetch trainer sessions");
        const data: TrainerSessionsAPI = await res.json();
        setTrainerSessions(data);
      } catch (error: any) {
        console.error("Error fetching sessions:", error);
        setTrainerSessions({ data: { count: 0, sessions: [] } });
        toast.error("Failed to fetch trainer sessions");
      } finally {
        setIsLoading(false);
      }
    };
    fetchSessions();
  }, [isAuthenticated, supabase]);

  // ------ Fetch Trainers ------
  const fetchTrainers = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("No active session");
      const { data, error } = await supabase
        .from("personal_trainers")
        .select("*")
        .eq("owner_id", session.user.id);
      if (error) throw error;
      setTrainers((data as PersonalTrainer[]) || []);
    } catch (error: any) {
      console.error("Error fetching trainers:", error);
      toast.error(error.message || "Failed to fetch trainers");
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchTrainers();
    }
  }, [isAuthenticated]);

  // ------ Chart Data Generation ------
  const generateRevenueChartData = useMemo(() => {
    if (!trainerSessions?.data?.sessions?.length) return null;

    const currentDate = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - i,
        1
      );
      months.push(
        `${date.getFullYear()}-${(date.getMonth() + 1)
          .toString()
          .padStart(2, "0")}`
      );
    }

    const revenueByTrainer = new Map<string, Map<string, number>>();
    trainerSessions.data.sessions.forEach((session) => {
      const sessionDate = new Date(session.session_date);
      const monthKey = `${sessionDate.getFullYear()}-${(
        sessionDate.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}`;
      if (months.includes(monthKey)) {
        if (!revenueByTrainer.has(session.trainer_name)) {
          revenueByTrainer.set(session.trainer_name, new Map());
        }
        const trainerData = revenueByTrainer.get(session.trainer_name)!;
        const currentRevenue = trainerData.get(monthKey) || 0;
        trainerData.set(monthKey, currentRevenue + Number(session.session_fee));
      }
    });

    const datasets = Array.from(revenueByTrainer.entries()).map(
      ([trainerName, monthData], index) => {
        const colors = [
          "#3B82F6",
          "#F59E0B",
          "#EF4444",
          "#8B5CF6",
          "#10B981",
          "#EC4899",
          "#14B8A6",
          "#6366F1",
          "#F97316",
          "#22C55E",
          "#0EA5E9",
          "#EAB308",
          "#84CC16",
          "#D946EF",
          "#475569",
        ];
        return {
          label: trainerName,
          data: months.map((month) => monthData.get(month) || 0),
          borderColor: colors[index % colors.length],
          backgroundColor: colors[index % colors.length] + "20",
          tension: 0.4,
        };
      }
    );

    return {
      labels: months.map((month) => {
        const [year, monthNum] = month.split("-");
        const date = new Date(parseInt(year), parseInt(monthNum) - 1);
        return date.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });
      }),
      datasets,
    };
  }, [trainerSessions]);

  const generateSessionCountChartData = useMemo(() => {
    if (!trainerSessions?.data?.sessions?.length) return null;

    const currentDate = new Date();
    const months: string[] = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() - i,
        1
      );
      months.push(
        `${date.getFullYear()}-${(date.getMonth() + 1)
          .toString()
          .padStart(2, "0")}`
      );
    }

    const sessionCountByTrainer = new Map<string, Map<string, number>>();
    trainerSessions.data.sessions.forEach((session) => {
      const sessionDate = new Date(session.session_date);
      const monthKey = `${sessionDate.getFullYear()}-${(
        sessionDate.getMonth() + 1
      )
        .toString()
        .padStart(2, "0")}`;
      if (months.includes(monthKey)) {
        if (!sessionCountByTrainer.has(session.trainer_name)) {
          sessionCountByTrainer.set(session.trainer_name, new Map());
        }
        const trainerData = sessionCountByTrainer.get(session.trainer_name)!;
        const currentCount = trainerData.get(monthKey) || 0;
        trainerData.set(monthKey, currentCount + 1);
      }
    });

    const datasets = Array.from(sessionCountByTrainer.entries()).map(
      ([trainerName, monthData], index) => {
        const colors = [
          "#3B82F6",
          "#F59E0B",
          "#EF4444",
          "#8B5CF6",
          "#10B981",
          "#EC4899",
          "#14B8A6",
          "#6366F1",
          "#F97316",
          "#22C55E",
          "#0EA5E9",
          "#EAB308",
          "#84CC16",
          "#D946EF",
          "#475569",
        ];
        return {
          label: trainerName,
          data: months.map((month) => monthData.get(month) || 0),
          borderColor: colors[index % colors.length],
          backgroundColor: colors[index % colors.length] + "20",
          tension: 0.4,
        };
      }
    );

    return {
      labels: months.map((month) => {
        const [year, monthNum] = month.split("-");
        const date = new Date(parseInt(year), parseInt(monthNum) - 1);
        return date.toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        });
      }),
      datasets,
    };
  }, [trainerSessions]);

  // ------ Metrics Logic ------
  const filterSessionsByPeriod = (sessions: TrainerSession[]) => {
    const now = new Date();
    let startDate = new Date();
    switch (timePeriod) {
      case "weekly":
        startDate.setDate(now.getDate() - 7);
        break;
      case "monthly":
        startDate.setMonth(now.getMonth() - 1);
        break;
      case "quarterly":
        startDate.setMonth(now.getMonth() - 3);
        break;
      case "half-yearly":
        startDate.setMonth(now.getMonth() - 6);
        break;
      case "yearly":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
      default:
        return sessions;
    }
    return sessions.filter((session) => {
      const sessionDate = new Date(session.session_date);
      return sessionDate >= startDate && sessionDate <= now;
    });
  };

  const getTotalRevenue = () => {
    if (!trainerSessions?.data?.sessions?.length) return 0;
    const filtered = filterSessionsByPeriod(trainerSessions.data.sessions);
    return filtered.reduce(
      (sum, session) => sum + (Number(session.session_fee) || 0),
      0
    );
  };

  const getSessionCount = () => {
    if (!trainerSessions?.data?.sessions?.length) return 0;
    return filterSessionsByPeriod(trainerSessions.data.sessions).length;
  };

  const getAverageSessionValue = () => {
    if (!trainerSessions?.data?.sessions?.length) return "0";
    const filtered = filterSessionsByPeriod(trainerSessions.data.sessions);
    const uniqueTrainers = new Map();
    filtered.forEach((s) => {
      if (s.trainer_id && !uniqueTrainers.has(s.trainer_id)) {
        uniqueTrainers.set(s.trainer_id, Number(s.session_fee) || 0);
      }
    });
    if (!uniqueTrainers.size) return "0";
    const totalFees = Array.from(uniqueTrainers.values()).reduce(
      (sum, fee) => sum + fee,
      0
    );
    return (totalFees / uniqueTrainers.size).toFixed(2);
  };

  const metrics = [
    {
      title: "Total PT Revenue",
      value: isLoading
        ? "Loading..."
        : `₹${getTotalRevenue().toLocaleString()}`,
      change: `Current ${timePeriod}`,
      icon: DollarSign,
      color: "text-green-600",
    },
    {
      title: "PT Sessions",
      value: isLoading ? "Loading..." : getSessionCount().toString(),
      change: `Current ${timePeriod}`,
      icon: Activity,
      color: "text-blue-600",
    },
    {
      title: "Avg. Session Value",
      value: isLoading ? "Loading..." : `₹${getAverageSessionValue()}`,
      change: "Per Trainer",
      icon: Activity,
      color: "text-orange-600",
    },
  ];

  // ------ Trainer Management ------
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        name === "totalPTAmount" ||
        name === "amountPaid" ||
        name === "balanceAmount"
          ? parseFloat(value) || 0
          : value,
    }));
  };

  const validateForm = (data: NewTrainer) => {
    if (!data.trainerName) return "Trainer name is required";
    if (data.totalPTAmount < 0) return "Total PT amount cannot be negative";
    if (data.amountPaid < 0) return "Amount paid cannot be negative";
    if (data.balanceAmount < 0) return "Balance amount cannot be negative";
    if (!data.ptStartDate) return "Start date is required";
    if (!data.ptEndDate) return "End date is required";
    if (new Date(data.ptStartDate) > new Date(data.ptEndDate)) {
      return "Start date must be before end date";
    }
    return null;
  };

  const handleSubmit = async () => {
    try {
      const validationError = validateForm(formData);
      if (validationError) {
        setErrorMessage(validationError);
        return;
      }

      setErrorMessage(null);
      const formDataToSend = new FormData();
      formDataToSend.append(
        "trainer",
        JSON.stringify({
          trainerName: formData.trainerName,
          totalPTAmount: formData.totalPTAmount,
          amountPaid: formData.amountPaid,
          balanceAmount: formData.balanceAmount,
          ptStartDate: formData.ptStartDate,
          ptEndDate: formData.ptEndDate,
        })
      );

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("User not authenticated. Please log in.");

      const res = await fetch("/api/personal_trainers", {
        method: "POST",
        body: formDataToSend,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to add trainer");
      }

      setFormData({
        trainerName: "",
        totalPTAmount: 0,
        amountPaid: 0,
        balanceAmount: 0,
        ptStartDate: "",
        ptEndDate: "",
      });
      setIsAddDialogOpen(false);
      await fetchTrainers();
      toast.success("Trainer added successfully!");
    } catch (error: any) {
      console.error("Error adding trainer:", error);
      setErrorMessage(
        error.message || "An error occurred while adding the trainer"
      );
    }
  };

  const handleEditTrainer = async () => {
    if (!editTrainer?.id) return;

    const validationError = validateForm({
      trainerName: editTrainer.trainer_name,
      totalPTAmount: editTrainer.total_pt_amount,
      amountPaid: editTrainer.amount_paid,
      balanceAmount: editTrainer.balance_amount,
      ptStartDate: editTrainer.pt_start_date,
      ptEndDate: editTrainer.pt_end_date,
    });

    if (validationError) {
      toast.error(validationError);
      return;
    }

    try {
      const formDataToSend = new FormData();
      formDataToSend.append(
        "trainer",
        JSON.stringify({
          trainerName: editTrainer.trainer_name,
          totalPTAmount: editTrainer.total_pt_amount,
          amountPaid: editTrainer.amount_paid,
          balanceAmount: editTrainer.balance_amount,
          ptStartDate: editTrainer.pt_start_date,
          ptEndDate: editTrainer.pt_end_date,
        })
      );

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("No active session");

      const res = await fetch(`/api/personal_trainers?id=${editTrainer.id}`, {
        method: "PUT",
        body: formDataToSend,
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to update trainer");
      }

      setEditTrainer(null);
      setIsEditDialogOpen(false);
      await fetchTrainers();
      toast.success("Trainer updated successfully!");
    } catch (error: any) {
      console.error("Update trainer error:", error);
      toast.error(error.message || "Failed to update trainer");
    }
  };

  const handleDeleteTrainer = async (id: string) => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("No active session");

      const res = await fetch(`/api/personal_trainers?id=${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "Failed to delete trainer");
      }

      await fetchTrainers();
      toast.success("Trainer deleted successfully!");
    } catch (error: any) {
      console.error("Delete trainer error:", error);
      toast.error(error.message || "Failed to delete trainer");
    }
  };

  // ------ Chart Components ------
  const RevenueChart = () => {
    const chartData = generateRevenueChartData;

    useEffect(() => {
      if (!chartData || typeof window === "undefined") return;

      const createChart = async () => {
        try {
          const { default: Chart } = await import("chart.js/auto");
          const canvas = document.getElementById(
            "revenueChart"
          ) as HTMLCanvasElement;
          if (!canvas) return;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          const existingChart = Chart.getChart(ctx);
          if (existingChart) {
            existingChart.destroy();
          }

          new Chart(ctx, {
            type: "line",
            data: chartData,
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    callback: (value) => "₹" + value.toLocaleString(),
                  },
                },
              },
              plugins: {
                legend: { position: "top" },
                tooltip: {
                  callbacks: {
                    label: (context) =>
                      `${
                        context.dataset.label
                      }: ₹${context.parsed.y.toLocaleString()}`,
                  },
                },
              },
            },
          });
        } catch (error) {
          console.error("Error rendering revenue chart:", error);
          toast.error("Failed to render revenue chart");
        }
      };

      createChart();
    }, [chartData]);

    if (!chartData || chartData.datasets.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <BarChart3 className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">No revenue data available</p>
            <p className="text-sm text-gray-500">
              Chart will appear when session data is loaded
            </p>
          </div>
        </div>
      );
    }
    return (
      <canvas
        id="revenueChart"
        className="w-full h-[300px]"
        aria-label="Revenue trend chart"
      />
    );
  };

  const SessionCountChart = () => {
    const chartData = generateSessionCountChartData;

    useEffect(() => {
      if (!chartData || typeof window === "undefined") return;

      const createChart = async () => {
        try {
          const { default: Chart } = await import("chart.js/auto");
          const canvas = document.getElementById(
            "sessionCountChart"
          ) as HTMLCanvasElement;
          if (!canvas) return;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;

          const existingChart = Chart.getChart(ctx);
          if (existingChart) {
            existingChart.destroy();
          }

          new Chart(ctx, {
            type: "line",
            data: chartData,
            options: {
              responsive: true,
              maintainAspectRatio: false,
              scales: {
                y: {
                  beginAtZero: true,
                  ticks: {
                    stepSize: 1,
                    callback: (value) =>
                      `${Math.floor(Number(value))} sessions`,
                  },
                },
              },
              plugins: {
                legend: { position: "top" },
                tooltip: {
                  callbacks: {
                    label: (context) =>
                      `${context.dataset.label}: ${context.parsed.y} sessions`,
                  },
                },
              },
            },
          });
        } catch (error) {
          console.error("Error rendering session count chart:", error);
          toast.error("Failed to render session count chart");
        }
      };

      createChart();
    }, [chartData]);

    if (!chartData || chartData.datasets.length === 0) {
      return (
        <div className="h-[300px] flex items-center justify-center bg-gray-50 rounded-lg">
          <div className="text-center">
            <Users className="h-12 w-12 text-gray-400 mx-auto mb-2" />
            <p className="text-gray-600">No session data available</p>
            <p className="text-sm text-gray-500">
              Chart will appear when session data is loaded
            </p>
          </div>
        </div>
      );
    }
    return (
      <canvas
        id="sessionCountChart"
        className="w-full h-[300px]"
        aria-label="Session count chart"
      />
    );
  };

  // ------ Pagination ------
  const filteredTrainers = trainers.filter((trainer) =>
    trainer.trainer_name.toLowerCase().includes(searchTerm.toLowerCase())
  );
  const totalPages = Math.ceil(filteredTrainers.length / itemsPerPage) || 1;
  const pageIndexStart = (currentPage - 1) * itemsPerPage;
  const paginatedTrainers = filteredTrainers.slice(
    pageIndexStart,
    pageIndexStart + itemsPerPage
  );

  if (!isAuthenticated) {
    return (
      <div className="flex-1 p-4 md:p-8 pt-6 text-center">
        <p className="text-red-600">{errorMessage}</p>
      </div>
    );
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
          <h2 className="text-3xl font-bold tracking-tight">PT Payments</h2>
          <p className="text-muted-foreground">
            Personal trainer reports and comprehensive gym insights
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add PT Payments
                </Button>
              </motion.div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Trainer</DialogTitle>
                <DialogDescription>
                  Enter details for the new personal trainer.
                </DialogDescription>
              </DialogHeader>
              {errorMessage && (
                <div className="text-red-600 text-sm mb-4">{errorMessage}</div>
              )}
              <div className="grid gap-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="trainerName">Trainer Name *</Label>
                  <Input
                    id="trainerName"
                    name="trainerName"
                    value={formData.trainerName}
                    onChange={handleInputChange}
                    required
                    placeholder="Enter trainer name"
                    aria-required="true"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="totalPTAmount">Total PT Amount (₹) *</Label>
                  <Input
                    id="totalPTAmount"
                    name="totalPTAmount"
                    type="number"
                    value={formData.totalPTAmount}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter total amount"
                    aria-required="true"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="amountPaid">Amount Paid (₹) *</Label>
                  <Input
                    id="amountPaid"
                    name="amountPaid"
                    type="number"
                    value={formData.amountPaid}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter amount paid"
                    aria-required="true"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="balanceAmount">Balance Amount (₹) *</Label>
                  <Input
                    id="balanceAmount"
                    name="balanceAmount"
                    type="number"
                    value={formData.balanceAmount}
                    onChange={handleInputChange}
                    required
                    min="0"
                    step="0.01"
                    placeholder="Enter balance amount"
                    aria-required="true"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ptStartDate">PT Start Date *</Label>
                  <div className="relative">
                    <Input
                      id="ptStartDate"
                      name="ptStartDate"
                      type="date"
                      value={formData.ptStartDate}
                      onChange={handleInputChange}
                      required
                      aria-required="true"
                    />
                    <Calendar className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ptEndDate">PT End Date *</Label>
                  <div className="relative">
                    <Input
                      id="ptEndDate"
                      name="ptEndDate"
                      type="date"
                      value={formData.ptEndDate}
                      onChange={handleInputChange}
                      required
                      aria-required="true"
                    />
                    <Calendar className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsAddDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={
                    !formData.trainerName ||
                    !formData.totalPTAmount ||
                    !formData.amountPaid ||
                    !formData.balanceAmount ||
                    !formData.ptStartDate ||
                    !formData.ptEndDate
                  }
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  Add Trainer
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <select
            value={timePeriod}
            onChange={(e) => setTimePeriod(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md"
            aria-label="Select time period"
          >
            <option value="weekly">This Week</option>
            <option value="monthly">This Month</option>
            <option value="quarterly">This Quarter</option>
            <option value="half-yearly">Last 6 Months</option>
            <option value="yearly">This Year</option>
          </select>
        </div>
      </motion.div>

      {/* Stats Cards */}
      <motion.div
        className="grid gap-4 md:grid-cols-3"
        variants={{
          hidden: { opacity: 0 },
          visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
        }}
        initial="hidden"
        animate="visible"
      >
        {[
          {
            title: "Total Trainers",
            value: trainers.length,
            icon: UserCheck,
            color: "text-blue-600",
          },
          {
            title: "Total PT Revenue",
            value: isLoading
              ? "Loading..."
              : `₹${getTotalRevenue().toLocaleString()}`,
            icon: DollarSign,
            color: "text-green-600",
          },
          {
            title: "PT Sessions",
            value: isLoading ? "Loading..." : getSessionCount().toString(),
            icon: Activity,
            color: "text-blue-600",
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.title}
            variants={{
              hidden: { opacity: 0, y: 20 },
              visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
            }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <motion.div
                  className="text-2xl font-bold"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{
                    type: "spring",
                    stiffness: 100,
                    delay: index * 0.1,
                  }}
                >
                  {stat.value}
                </motion.div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </motion.div>

      {/* Trainers Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Personal Trainers List</CardTitle>
            <CardDescription>
              Manage your personal trainers and their details.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative flex-1 mb-4">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search trainers..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8"
                aria-label="Search trainers"
              />
            </div>
            <Table className="table-fixed w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[20%]">Trainer Name</TableHead>
                  <TableHead className="w-[15%]">Total PT Amount</TableHead>
                  <TableHead className="w-[15%]">Amount Paid</TableHead>
                  <TableHead className="w-[15%]">Balance Amount</TableHead>
                  <TableHead className="w-[15%]">Start Date</TableHead>
                  <TableHead className="w-[15%]">End Date</TableHead>
                  <TableHead className="w-[10%] text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedTrainers.map((trainer, index) => (
                  <motion.tr
                    key={trainer.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="hover:bg-muted/50"
                  >
                    <TableCell className="font-medium">
                      {trainer.trainer_name}
                    </TableCell>
                    <TableCell>
                      ₹{trainer.total_pt_amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      ₹{trainer.amount_paid.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      ₹{trainer.balance_amount.toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {new Date(trainer.pt_start_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      {new Date(trainer.pt_end_date).toLocaleDateString()}
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            className="h-8 w-8 p-0"
                            aria-label="More actions"
                          >
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              setViewTrainer(trainer);
                              setIsViewDialogOpen(true);
                            }}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              setEditTrainer(trainer);
                              setIsEditDialogOpen(true);
                            }}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-red-600"
                            onClick={() => handleDeleteTrainer(trainer.id)}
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
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                {filteredTrainers.length === 0 ? (
                  <span>No trainers</span>
                ) : (
                  <span>
                    Showing {pageIndexStart + 1}-
                    {Math.min(
                      pageIndexStart + itemsPerPage,
                      filteredTrainers.length
                    )}{" "}
                    of {filteredTrainers.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => p - 1)}
                  aria-label="Previous page"
                >
                  Prev
                </Button>
                <span className="text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => p + 1)}
                  aria-label="Next page"
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* View Dialog */}
      {viewTrainer && (
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Trainer Details</DialogTitle>
              <DialogDescription>
                View complete trainer information.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div>
                <Label className="text-muted-foreground">Trainer Name</Label>
                <p className="text-sm font-medium">
                  {viewTrainer.trainer_name}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Total PT Amount</Label>
                <p className="text-sm font-medium">
                  ₹{viewTrainer.total_pt_amount.toLocaleString()}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Amount Paid</Label>
                <p className="text-sm font-medium">
                  ₹{viewTrainer.amount_paid.toLocaleString()}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Balance Amount</Label>
                <p className="text-sm font-medium">
                  ₹{viewTrainer.balance_amount.toLocaleString()}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">Start Date</Label>
                <p className="text-sm font-medium">
                  {new Date(viewTrainer.pt_start_date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">End Date</Label>
                <p className="text-sm font-medium">
                  {new Date(viewTrainer.pt_end_date).toLocaleDateString()}
                </p>
              </div>
              <div>
                <Label className="text-muted-foreground">
                  Government ID Attachment
                </Label>
                {viewTrainer.govt_id_attachment ? (
                  <a
                    href={viewTrainer.govt_id_attachment}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                    aria-label="View government ID attachment"
                  >
                    View Attachment
                  </a>
                ) : (
                  <p className="text-sm text-muted-foreground">No attachment</p>
                )}
              </div>
            </div>
            <div className="flex justify-end">
              <Button
                variant="outline"
                onClick={() => setIsViewDialogOpen(false)}
              >
                Close
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Dialog */}
      {editTrainer && (
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Trainer</DialogTitle>
              <DialogDescription>Update trainer details.</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="trainerName">Trainer Name *</Label>
                <Input
                  id="trainerName"
                  name="trainerName"
                  value={editTrainer.trainer_name}
                  onChange={(e) =>
                    setEditTrainer({
                      ...editTrainer,
                      trainer_name: e.target.value,
                    })
                  }
                  required
                  placeholder="Enter trainer name"
                  aria-required="true"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="totalPTAmount">Total PT Amount (₹) *</Label>
                <Input
                  id="totalPTAmount"
                  name="totalPTAmount"
                  type="number"
                  value={editTrainer.total_pt_amount}
                  onChange={(e) =>
                    setEditTrainer({
                      ...editTrainer,
                      total_pt_amount: parseFloat(e.target.value) || 0,
                    })
                  }
                  required
                  min="0"
                  step="0.01"
                  placeholder="Enter total amount"
                  aria-required="true"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="amountPaid">Amount Paid (₹) *</Label>
                <Input
                  id="amountPaid"
                  name="amountPaid"
                  type="number"
                  value={editTrainer.amount_paid}
                  onChange={(e) =>
                    setEditTrainer({
                      ...editTrainer,
                      amount_paid: parseFloat(e.target.value) || 0,
                    })
                  }
                  required
                  min="0"
                  step="0.01"
                  placeholder="Enter amount paid"
                  aria-required="true"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="balanceAmount">Balance Amount (₹) *</Label>
                <Input
                  id="balanceAmount"
                  name="balanceAmount"
                  type="number"
                  value={editTrainer.balance_amount}
                  onChange={(e) =>
                    setEditTrainer({
                      ...editTrainer,
                      balance_amount: parseFloat(e.target.value) || 0,
                    })
                  }
                  required
                  min="0"
                  step="0.01"
                  placeholder="Enter balance amount"
                  aria-required="true"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="ptStartDate">PT Start Date *</Label>
                <div className="relative">
                  <Input
                    id="ptStartDate"
                    name="ptStartDate"
                    type="date"
                    value={editTrainer.pt_start_date}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        pt_start_date: e.target.value,
                      })
                    }
                    required
                    aria-required="true"
                  />
                  <Calendar className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="ptEndDate">PT End Date *</Label>
                <div className="relative">
                  <Input
                    id="ptEndDate"
                    name="ptEndDate"
                    type="date"
                    value={editTrainer.pt_end_date}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        pt_end_date: e.target.value,
                      })
                    }
                    required
                    aria-required="true"
                  />
                  <Calendar className="absolute right-2 top-2.5 h-4 w-4 text-gray-400" />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => setIsEditDialogOpen(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={handleEditTrainer}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={
                  !editTrainer.trainer_name ||
                  !editTrainer.total_pt_amount ||
                  !editTrainer.amount_paid ||
                  !editTrainer.balance_amount ||
                  !editTrainer.pt_start_date ||
                  !editTrainer.pt_end_date
                }
              >
                Update Trainer
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </motion.div>
  );
}
