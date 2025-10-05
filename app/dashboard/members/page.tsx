"use client";

import { useState, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Users,
  Search,
  MoreHorizontal,
  Edit,
  Trash2,
  Phone,
  Mail,
  Calendar,
  Filter,
  Clock,
  Plus,
  History,
  Weight,
  Ruler,
  IndianRupee,
  LogIn,
  LogOut,
  X,
  Upload,
  FileText,
  Award,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { useRouter } from "next/navigation";
import { useTrainerStore, useMemberStore } from "@/lib/store";
import { Switch } from "@/components/ui/switch";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const supabase = createClientComponentClient();

const govtIdTypes = ["Aadhar", "Driving Licence", "Passport", "Voter ID"];
const genders = ["Male", "Female", "Other"];
const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface PackageType {
  id: string;
  name: string;
  description: string;
  duration_days: number;
  price: number;
  discount: number;
  subscribers: number;
  isActive: boolean;
  weekdays: string[];
  notificationSent: boolean;
  responses: any[];
  features: string[];
}

interface PersonalTrainerData {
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

export default function MembersPage() {
  const router = useRouter();
  const { trainers, fetchTrainers } = useTrainerStore();
  const { checkInMember, checkOutMember } = useMemberStore();

  const [members, setMembers] = useState<any[]>([]);
  const [mounted, setMounted] = useState(false);
  const [personalTrainers, setPersonalTrainers] = useState<
    PersonalTrainerData[]
  >([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  const formatINR = (n: number) =>
    `₹${Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);
  const [detailsMember, setDetailsMember] = useState<any>(null);
  const [addLoading, setAddLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [packages, setPackages] = useState<PackageType[]>([]);

  const [includePayment, setIncludePayment] = useState(false);
  const [includePersonalTrainer, setIncludePersonalTrainer] = useState(false);
  const [ptDetails, setPtDetails] = useState({
    total_pt_amount: 0,
    amount_paid: 0,
    balance_amount: 0,
    pt_start_date: new Date().toISOString().split("T")[0],
    pt_end_date: "",
  });

  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize: number = 10;

  const [sortField, setSortField] = useState<string>("created_at");
  const [sortDirection, setSortDirection] = useState<"asc" | "desc">("desc");

  const [newMember, setNewMember] = useState({
    full_name: "",
    email: "",
    phone: "",
    gender: "",
    date_of_birth: "",
    emergency_contact: { name: "", phone: "", relationship: "" },
    govt_id_type: "",
    govt_id_num: "",
    balance: 0,
    pt_balance: 0,
    personal_trainer: false,
    personal_trainer_id: "",
    personal_trainer_name: "",
    weight: 0,
    notes: "",
    height: 0,
    status: "Active",
    address: "",
    blood_group: "",
    medical_condition: "",
    goals: "",
    referred_by: "",
    cancellation_reason: "",
    rating: 0,
    selectedPackage: "",
    amount: 0,
    paymentMode: "Cash",
    joiningDate: new Date().toISOString().split("T")[0],
    packageEndDate: "",
    paymentDescription: "",
  });

  // Fetch Personal Trainers Data
  const fetchPersonalTrainers = async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        console.error("No active session for fetching personal trainers");
        return;
      }

      const response = await fetch("/api/personal_trainers", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
      });

      if (!response.ok) {
        throw new Error(
          `Failed to fetch personal trainers: ${response.status}`
        );
      }

      const result = await response.json();

      if (result.success && Array.isArray(result.data)) {
        setPersonalTrainers(result.data);
        console.log(
          "Personal trainers fetched successfully:",
          result.data.length
        );
      } else {
        console.error("Invalid personal trainers response format:", result);
        setPersonalTrainers([]);
      }
    } catch (error: any) {
      console.error("Error fetching personal trainers:", error);
      toast.error("Failed to fetch personal trainers data");
      setPersonalTrainers([]);
    }
  };

  const createPersonalTrainerSession = async (member: any) => {
    try {
      const response = await fetch("/api/trainers_dash", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          trainer_id: member.personal_trainer,
          member_id: member.id,
          session_date: new Date().toISOString().split("T")[0],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error(
          "Failed to create personal trainer session:",
          errorData.error
        );
        toast.warning("Member checked in but failed to create trainer session");
        return;
      }

      const result = await response.json();
      console.log("Personal trainer session created:", result.data);
      toast.success("Personal trainer session scheduled!");
    } catch (error) {
      console.error("Error creating personal trainer session:", error);
      toast.warning("Member checked in but failed to create trainer session");
    }
  };

  const handleToggleCheckIn = async (member: any) => {
    try {
      if (member.is_active) {
        await checkOutMember(member.id);
        toast.success(`${member.full_name} checked out`);
      } else {
        await checkInMember(member.id);

        if (member.personal_trainer_opted && member.personal_trainer) {
          await createPersonalTrainerSession(member);
        }

        toast.success(`${member.full_name} checked in`);
      }
      await fetchMembers();
    } catch (e: any) {
      toast.error(e.message || "Failed to update member status");
    }
  };

  const [editMember, setEditMember] = useState({
    full_name: "",
    email: "",
    phone: "",
    gender: "",
    date_of_birth: "",
    emergency_contact: { name: "", phone: "", relationship: "" },
    govt_id_type: "",
    govt_id_num: "",
    balance: 0,
    pt_balance: 0,
    personal_trainer_opted: false,
    personal_trainer_uuid: "",
    weight: 0,
    height: 0,
    status: "Active",
  });

  async function fetchPackages() {
    const response = await fetch("/api/packages", {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
      },
    });
    const result = await response.json();
    if (Array.isArray(result.data)) {
      const formatted = result.data.map((pack: any) => ({
        id: pack.id,
        name: pack.name,
        description: pack.description,
        duration_days: pack.duration_days,
        price: pack.price,
        discount: pack.discount,
        subscribers: pack.subscribers,
        isActive: pack.is_active,
        weekdays: pack.weekdays,
        notificationSent: pack.notificationSent,
        responses: pack.responses,
        features: pack.features,
      }));
      setPackages(formatted);
    }
  }

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) {
        toast.error("You must be logged in to access the dashboard");
        router.push("/login");
        return;
      }

      // Fetch all required data
      await Promise.all([
        fetchMembers(),
        fetchTrainers(),
        fetchPersonalTrainers(),
        fetchPackages(),
      ]);
    };

    checkAuthAndFetch();
  }, [fetchTrainers, router]);

  function generateMemberId() {
    const prefix = "MBR";
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const randomNum = Math.floor(1000 + Math.random() * 9000);
    return `${prefix}-${date}-${randomNum}`;
  }

  const fetchMembers = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const user = session?.user;

    if (!user) {
      toast.error("You must be logged in to fetch members");
      return;
    }

    const { data, error } = await supabase
      .from("members")
      .select("*")
      .eq("owner_id", user.id);

    if (error) {
      toast.error("Failed to fetch members: " + error.message);
      return;
    }

    const latestPaymentsResponse = await fetch("/api/members/latest-payments");
    const latestPaymentsResult = await latestPaymentsResponse.json();
    const latestPayments = latestPaymentsResult.data || {};

    const enhancedData =
      data?.map((m) => {
        const latestPayment = latestPayments[m.phone];
        const packageEndDate = latestPayment?.due_date || m.package_end_date;
        const joinDate =
          latestPayment?.joining_date || m.date_of_joining || null;
        const membershipAmount = latestPayment?.amount || m.amount_paid || 0;

        let payment_status: string | undefined = undefined;
        if (latestPayment?.due_date) {
          const currentDate = new Date();
          currentDate.setHours(0, 0, 0, 0);
          const dueDate = new Date(latestPayment.due_date);
          dueDate.setHours(0, 0, 0, 0);

          if (
            latestPayment.direction === "debit" ||
            latestPayment.mark === true
          ) {
            payment_status = "done";
          } else if (currentDate.getTime() === dueDate.getTime()) {
            payment_status = "complete";
          } else if (currentDate < dueDate) {
            payment_status = "active";
          } else {
            payment_status = "pending";
          }
        }

        const computedStatus = latestPayment
          ? payment_status ?? computeStatus(m, packageEndDate)
          : "done";

        return {
          ...m,
          full_name: `${m.first_name}${
            m.middle_name ? " " + m.middle_name : ""
          } ${m.last_name}`,
          height: m.height_feet
            ? Math.round(m.height_feet * 30.48 + m.height_inches * 2.54)
            : 0,
          date_of_joining: joinDate,
          package_end_date: packageEndDate,
          amount_paid: membershipAmount,
          payment_status,
          status: computedStatus,
        };
      }) || [];
    setMembers(enhancedData);
  };

  const computeStatus = (member: any, packageEndDate?: string) => {
    if (member.cancellation_date) return "Cancelled";

    if (packageEndDate) {
      const endDate = new Date(packageEndDate);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (endDate < today) return "Pending";
    }

    return "Active";
  };

  const filteredMembers = members
    .filter((member) => {
      const matchesSearch =
        member.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        member.phone.includes(searchTerm);
      const matchesStatus = (() => {
        if (statusFilter === "all") return true;
        if (statusFilter === "pt") return !!member.personal_trainer;
        if (statusFilter === "checked_in")
          return (
            !!member.is_active && (member.status || "").toLowerCase() !== "done"
          );
        if (statusFilter === "checked_out") return !member.is_active;
        const s = (member.status || "").toLowerCase();
        const f = (statusFilter || "").toLowerCase();
        if (f === "active") return s === "active" || s === "complete";
        if (f === "cancelled") return s === "cancelled" || s === "done";
        return s === f;
      })();
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      let aValue = a[sortField as keyof typeof a];
      let bValue = b[sortField as keyof typeof a];

      if (sortField === "full_name") {
        aValue = a.full_name || "";
        bValue = b.full_name || "";
      } else if (
        sortField === "date_of_joining" ||
        sortField === "package_start_date"
      ) {
        aValue = a.date_of_joining || a.package_start_date || "";
        bValue = b.date_of_joining || b.package_start_date || "";
      } else if (sortField === "balance") {
        aValue = a.balance || 0;
        bValue = b.balance || 0;
      } else if (sortField === "amount_paid") {
        aValue = a.amount_paid || 0;
        bValue = b.amount_paid || 0;
      }

      if (
        aValue &&
        bValue &&
        (sortField === "created_at" ||
          sortField === "date_of_joining" ||
          sortField === "package_start_date" ||
          sortField === "package_end_date")
      ) {
        const dateA = new Date(aValue as string).getTime();
        const dateB = new Date(bValue as string).getTime();
        return sortDirection === "asc" ? dateA - dateB : dateB - dateA;
      }

      if (typeof aValue === "number" && typeof bValue === "number") {
        return sortDirection === "asc" ? aValue - bValue : bValue - aValue;
      }

      if (typeof aValue === "string" && typeof bValue === "string") {
        const comparison = aValue.localeCompare(bValue);
        return sortDirection === "asc" ? comparison : -comparison;
      }

      return 0;
    });

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, members.length, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(filteredMembers.length / pageSize));
  const pageIndexStart = (currentPage - 1) * pageSize;
  const paginatedMembers = filteredMembers.slice(
    pageIndexStart,
    pageIndexStart + pageSize
  );

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  };

  const getSortIcon = (field: string) => {
    if (sortField !== field) {
      return <span className="text-muted-foreground">↕</span>;
    }
    return sortDirection === "asc" ? "↑" : "↓";
  };

  const handleUnifiedSubmit = async () => {
    setAddLoading(true);

    if (
      !newMember.full_name ||
      !newMember.email ||
      !newMember.phone ||
      !newMember.gender ||
      !newMember.date_of_birth
    ) {
      toast.error("Please fill in all required member fields.");
      setAddLoading(false);
      return;
    }

    if (includePersonalTrainer) {
      if (
        !newMember.personal_trainer_id ||
        !ptDetails.total_pt_amount ||
        !ptDetails.amount_paid ||
        !ptDetails.balance_amount ||
        !ptDetails.pt_start_date ||
        !ptDetails.pt_end_date
      ) {
        toast.error("Please fill in all required personal trainer fields.");
        setAddLoading(false);
        return;
      }
    }

    if (includePayment) {
      if (
        !newMember.amount ||
        !newMember.paymentMode ||
        !newMember.joiningDate
      ) {
        toast.error(
          "Please fill in all required payment fields or turn off the toggle."
        );
        setAddLoading(false);
        return;
      }
      if (newMember.selectedPackage === "custom" && !newMember.packageEndDate) {
        toast.error("Please provide an end date for the custom package.");
        setAddLoading(false);
        return;
      }
    }

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("You must be logged in");

      const names = newMember.full_name.trim().split(/\s+/);
      const first_name = names[0];
      const last_name = names.length > 1 ? names.pop() : "";
      const middle_name = names.length > 1 ? names.join(" ") : null;

      let height_feet = null;
      let height_inches = null;
      if (newMember.height > 0) {
        const totalInches = newMember.height / 2.54;
        height_feet = Math.floor(totalInches / 12);
        height_inches = Math.round(totalInches % 12);
      }

      const memberData = {
        member_id: generateMemberId(),
        first_name,
        middle_name,
        last_name,
        email: newMember.email,
        phone: newMember.phone,
        date_of_birth: newMember.date_of_birth,
        gender: newMember.gender,
        weight: newMember.weight || null,
        height_feet,
        height_inches,
        address: newMember.address || null,
        blood_group: newMember.blood_group || null,
        medical_condition: newMember.medical_condition || null,
        emergency_contact: newMember.emergency_contact,
        goals: newMember.goals || null,
        referred_by: newMember.referred_by || null,
        package_id: null,
        package_start_date: includePayment ? newMember.joiningDate : null,
        package_end_date: null,
        amount_paid: includePayment ? newMember.amount : 0,
        balance: newMember.balance || 0,
        notes: newMember.notes || null,
        personal_trainer_opted: includePersonalTrainer,
        personal_trainer: includePersonalTrainer
          ? newMember.personal_trainer_id
          : null,
        personal_trainer_name: includePersonalTrainer
          ? trainers.find((t) => t.id === newMember.personal_trainer_id)
              ?.first_name
          : null,

        pt_total_amount: includePersonalTrainer ? ptDetails.total_pt_amount : null,  
  pt_amount_paid: includePersonalTrainer ? ptDetails.amount_paid : null,  
  pt_balance_amount: includePersonalTrainer ? ptDetails.balance_amount : null,  
  pt_start_date: includePersonalTrainer ? ptDetails.pt_start_date : null,  
  pt_end_date: includePersonalTrainer ? ptDetails.pt_end_date : null,    
        govt_id_type: newMember.govt_id_type || null,
        govt_id_num: newMember.govt_id_num || null,
        govt_id_attachment: null,
        rating: null,
        cancellation_reason: null,
        cancellation_date: null,
        owner_id: user.id,
      };

      const paymentData = includePayment
        ? {
            invoice_id: `INV-${Date.now()}`,
            package_id:
              newMember.selectedPackage === "custom"
                ? null
                : newMember.selectedPackage,
            amount: newMember.amount,
            payment_mode: [newMember.paymentMode],
            transaction_date: newMember.joiningDate,
            payment_status: "Paid",
            due_date: newMember.packageEndDate,
            joining_date: newMember.joiningDate,
            balance: 0,
            payment_direction: "credit",
            description: newMember.paymentDescription,
            owner_id: user.id,
          }
        : null;

      // First, create the member
      const response = await fetch("/api/members", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          member: memberData,
          payment: paymentData,
        }),
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to add member");


// Commenting out personal trainer record creation for now since it's integrated above in member creation 
      // // If personal trainer is included, create the personal trainer record
      // if (includePersonalTrainer) {
      //   try {
      //     const selectedTrainer = trainers.find(
      //       (t) => t.id === newMember.personal_trainer_id
      //     );

      //     const ptFormData = new FormData();
      //     ptFormData.append(
      //       "trainer",
      //       JSON.stringify({
      //         trainerName: selectedTrainer
      //           ? `${selectedTrainer.first_name}${
      //               selectedTrainer.last_name
      //                 ? ` ${selectedTrainer.last_name}`
      //                 : ""
      //             }`
      //           : "Unknown Trainer",
      //         totalPTAmount: ptDetails.total_pt_amount,
      //         amountPaid: ptDetails.amount_paid,
      //         balanceAmount: ptDetails.balance_amount,
      //         ptStartDate: ptDetails.pt_start_date,
      //         ptEndDate: ptDetails.pt_end_date,
      //       })
      //     );

      //     const ptResponse = await fetch("/api/personal_trainers", {
      //       method: "POST",
      //       body: ptFormData,
      //       headers: {
      //         Authorization: `Bearer ${session.access_token}`,
      //       },
      //     });

      //     if (!ptResponse.ok) {
      //       const ptError = await ptResponse.json();
      //       console.error("Failed to create personal trainer:", ptError);
      //       toast.warning(
      //         "Member created but failed to create personal trainer record"
      //       );
      //     } else {
      //       console.log("Personal trainer record created successfully");
      //     }
      //   } catch (ptError) {
      //     console.error("Error creating personal trainer:", ptError);
      //     toast.warning(
      //       "Member created but failed to create personal trainer record"
      //     );
      //   }
      // }

      // Reset form
      setNewMember({
        full_name: "",
        email: "",
        phone: "",
        gender: "",
        date_of_birth: "",
        emergency_contact: { name: "", phone: "", relationship: "" },
        govt_id_type: "",
        govt_id_num: "",
        balance: 0,
        pt_balance: 0,
        personal_trainer: false,
        personal_trainer_id: "",
        personal_trainer_name: "",
        weight: 0,
        notes: "",
        height: 0,
        status: "Active",
        address: "",
        blood_group: "",
        medical_condition: "",
        goals: "",
        referred_by: "",
        cancellation_reason: "",
        rating: 0,
        selectedPackage: "",
        amount: 0,
        paymentMode: "Cash",
        joiningDate: new Date().toISOString().split("T")[0],
        packageEndDate: "",
        paymentDescription: "",
      });

      setPtDetails({
        total_pt_amount: 0,
        amount_paid: 0,
        balance_amount: 0,
        pt_start_date: new Date().toISOString().split("T")[0],
        pt_end_date: "",
      });

      setIncludePayment(false);
      setIncludePersonalTrainer(false);

      setIsAddDialogOpen(false);
      toast.success(`Welcome ${newMember.full_name}!`);

      // Refresh all data
      await Promise.all([fetchMembers(), fetchPersonalTrainers()]);
    } catch (error: any) {
      toast.error(error.message || "Failed to add member");
    } finally {
      setAddLoading(false);
    }
  };

  const handlePackageChange = (value: string) => {
    const selectedPackage = packages.find((pkg) => pkg.id === value);
    let newAmount = 0;
    let newPackageEndDate = "";

    if (value === "custom") {
      newAmount = 0;
      newPackageEndDate = "";
    } else if (selectedPackage) {
      newAmount = selectedPackage.price;
      const startDate = new Date(newMember.joiningDate);
      startDate.setDate(startDate.getDate() + selectedPackage.duration_days);
      newPackageEndDate = startDate.toISOString().split("T")[0];
    }

    setNewMember({
      ...newMember,
      selectedPackage: value,
      amount: newAmount,
      packageEndDate: newPackageEndDate,
    });
  };

  const handleViewHistory = (member: any) => {
    router.push(`/dashboard/payments?member=${member.phone}`);
  };

  const handleDeleteMember = async (id: string) => {
    try {
      const response = await fetch(`/api/members/${id}`, {
        method: "DELETE",
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Failed to remove member");

      toast.success("Member removed successfully");
      await fetchMembers();
    } catch (error: any) {
      toast.error(error.message || "Failed to remove member");
    }
  };

  const handleEditMember = (member: any) => {
    setSelectedMember(member);

    let height_feet = 0;
    let height_inches = 0;
    if (member.height) {
      const totalInches = member.height / 2.54;
      height_feet = Math.floor(totalInches / 12);
      height_inches = Math.round(totalInches % 12);
    }

    setEditMember({
      full_name: member.full_name,
      email: member.email,
      phone: member.phone,
      gender: member.gender,
      date_of_birth: member.date_of_birth,
      emergency_contact: member.emergency_contact || {
        name: "",
        phone: "",
        relationship: "",
      },
      govt_id_type: member.govt_id_type || "",
      govt_id_num: member.govt_id_num || "",
      balance: member.balance || 0,
      pt_balance: member.pt_balance || 0,
      personal_trainer_opted: member.personal_trainer_opted || false,
      personal_trainer_uuid: member.personal_trainer || "",
      weight: member.weight || 0,
      height: member.height || 0,
      status: member.status,
    });

    setIsEditDialogOpen(true);
  };

  const handleUpdateMember = async () => {
    setEditLoading(true);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user;
      if (!user) throw new Error("You must be logged in");

      const names = editMember.full_name.trim().split(/\s+/);
      const first_name = names[0];
      const last_name = names.length > 1 ? names.pop() : "";
      const middle_name = names.length > 1 ? names.join(" ") : null;

      let height_feet = null;
      let height_inches = null;
      if (editMember.height > 0) {
        const totalInches = editMember.height / 2.54;
        height_feet = Math.floor(totalInches / 12);
        height_inches = Math.round(totalInches % 12);
      }

      const memberData = {
        first_name,
        middle_name,
        last_name,
        email: editMember.email,
        phone: editMember.phone,
        date_of_birth: editMember.date_of_birth,
        gender: editMember.gender,
        weight: editMember.weight || null,
        height_feet,
        height_inches,
        emergency_contact: editMember.emergency_contact,
        personal_trainer_opted: editMember.personal_trainer_opted || null,
        personal_trainer: editMember.personal_trainer_opted
          ? editMember.personal_trainer_uuid || null
          : null,
        govt_id_type: editMember.govt_id_type || null,
        govt_id_num: editMember.govt_id_num || null,
        balance: editMember.balance || 0,
      };

      const response = await fetch(`/api/members/${selectedMember.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(memberData),
      });

      const result = await response.json();
      if (!response.ok)
        throw new Error(result.error || "Failed to update member");

      toast.success(`${editMember.full_name} updated successfully!`);
      setIsEditDialogOpen(false);
      setSelectedMember(null);
      await fetchMembers();
    } catch (error: any) {
      toast.error(error.message || "Failed to update member");
    } finally {
      setEditLoading(false);
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: 0.5,
      },
    },
  };

  const isFormValid = () => {
    if (
      !newMember.full_name ||
      !newMember.email ||
      !newMember.phone ||
      !newMember.gender ||
      !newMember.date_of_birth
    ) {
      return false;
    }
    if (includePersonalTrainer) {
      if (
        !newMember.personal_trainer_id ||
        !ptDetails.total_pt_amount ||
        !ptDetails.amount_paid ||
        !ptDetails.balance_amount ||
        !ptDetails.pt_start_date ||
        !ptDetails.pt_end_date
      ) {
        return false;
      }
    }
    if (includePayment) {
      if (
        !newMember.amount ||
        !newMember.paymentMode ||
        !newMember.joiningDate
      ) {
        return false;
      }
      if (newMember.selectedPackage === "custom" && !newMember.packageEndDate) {
        return false;
      }
    }
    return true;
  };

  const getButtonText = () => {
    if (addLoading) {
      return "Adding...";
    }
    return "Add Member";
  };

  return (
    <motion.div
      className="flex-1 space-y-4 p-4 md:p-8 pt-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="flex items-center justify-between"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Members</h2>
          <p className="text-muted-foreground">
            Manage your gym members, trainers, activities, and packages
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <motion.div
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Button className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="mr-2 h-4 w-4" />
                  Add New Member
                </Button>
              </motion.div>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Add New Member</DialogTitle>
                <DialogDescription>
                  Create a new member profile and optionally add an initial
                  payment.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold">Member Information</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="full_name">Full Name *</Label>
                      <Input
                        id="full_name"
                        value={newMember.full_name}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            full_name: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="email">Email *</Label>
                      <Input
                        id="email"
                        type="email"
                        value={newMember.email}
                        onChange={(e) =>
                          setNewMember({ ...newMember, email: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="phone">Phone *</Label>
                      <PhoneInput
                        placeholder="Enter phone number"
                        value={newMember.phone}
                        onChange={(value) =>
                          setNewMember({ ...newMember, phone: value || "" })
                        }
                        defaultCountry="IN"
                        international
                        countryCallingCodeEditable={false}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                      />
                      {newMember.phone &&
                        !isValidPhoneNumber(newMember.phone) && (
                          <p className="text-sm text-red-600">
                            Please enter a valid phone number
                          </p>
                        )}
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gender">Gender *</Label>
                      <Select
                        onValueChange={(value) =>
                          setNewMember({ ...newMember, gender: value })
                        }
                        value={newMember.gender}
                      >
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
                      <Label htmlFor="date_of_birth">Date of Birth *</Label>
                      <Input
                        id="date_of_birth"
                        type="date"
                        value={newMember.date_of_birth}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            date_of_birth: e.target.value,
                          })
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="weight">Weight (kg) - Optional</Label>
                      <div className="relative">
                        <Weight className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="weight"
                          type="number"
                          min="0"
                          step="0.1"
                          value={newMember.weight || ""}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            setNewMember({
                              ...newMember,
                              weight: value >= 0 ? value : 0,
                            });
                          }}
                          className="pl-8"
                          placeholder="70"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="height">Height (cm) - Optional</Label>
                      <div className="relative">
                        <Ruler className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="height"
                          type="number"
                          min="0"
                          step="0.1"
                          value={newMember.height || ""}
                          onChange={(e) => {
                            const value = parseFloat(e.target.value);
                            setNewMember({
                              ...newMember,
                              height: value >= 0 ? value : 0,
                            });
                          }}
                          className="pl-8"
                          placeholder="175"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="balance">Current Balance</Label>
                      <Input
                        id="balance"
                        type="number"
                        step="0.01"
                        value={newMember.balance}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            balance: Number(e.target.value),
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="address">Address</Label>
                      <Textarea
                        id="address"
                        value={newMember.address}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            address: e.target.value,
                          })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="notes">Notes</Label>
                      <Textarea
                        id="notes"
                        value={newMember.notes}
                        onChange={(e) =>
                          setNewMember({ ...newMember, notes: e.target.value })
                        }
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="blood_group">Blood Group</Label>
                      <Select
                        value={newMember.blood_group}
                        onValueChange={(value) =>
                          setNewMember({ ...newMember, blood_group: value })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select blood group" />
                        </SelectTrigger>
                        <SelectContent>
                          {bloodGroups.map((group) => (
                            <SelectItem key={group} value={group}>
                              {group}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="medical_condition">
                        Medical Condition
                      </Label>
                      <Textarea
                        id="medical_condition"
                        value={newMember.medical_condition}
                        onChange={(e) =>
                          setNewMember({
                            ...newMember,
                            medical_condition: e.target.value,
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4 border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      Assign Personal Trainer
                    </h3>
                    <Switch
                      checked={includePersonalTrainer}
                      onCheckedChange={(checked) => {
                        setIncludePersonalTrainer(checked);
                        if (!checked) {
                          setNewMember({
                            ...newMember,
                            personal_trainer_id: "",
                          });
                        }
                      }}
                    />
                  </div>
                  {includePersonalTrainer && (
                    <Tabs defaultValue="trainer" className="w-full">
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="trainer">
                          Trainer Selection
                        </TabsTrigger>
                        <TabsTrigger value="details">
                          Trainer Details
                        </TabsTrigger>
                      </TabsList>
                      <TabsContent value="trainer" className="space-y-4 pt-4">
                        <div className="space-y-2">
                          <Label htmlFor="personal_trainer_id">
                            Select Personal Trainer *
                          </Label>
                          <Select
                            value={newMember.personal_trainer_id}
                            onValueChange={(value) =>
                              setNewMember({
                                ...newMember,
                                personal_trainer_id: value,
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Choose a personal trainer" />
                            </SelectTrigger>
                            <SelectContent>
                              {trainers.length > 0 ? (
                                trainers.map((trainer) => (
                                  <SelectItem
                                    key={trainer.id}
                                    value={trainer.id}
                                  >
                                    {trainer.first_name}{" "}
                                    {trainer.last_name ? trainer.last_name : ""}
                                  </SelectItem>
                                ))
                              ) : (
                                <SelectItem value="no_trainers" disabled>
                                  No trainers available
                                </SelectItem>
                              )}
                            </SelectContent>
                          </Select>
                        </div>
                      </TabsContent>
                      <TabsContent value="details" className="space-y-4 pt-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-2">
                            <Label htmlFor="pt_total_amount">
                              Total PT Amount
                            </Label>
                            <Input
                              id="pt_total_amount"
                              type="number"
                              value={ptDetails.total_pt_amount}
                              onChange={(e) =>
                                setPtDetails({
                                  ...ptDetails,
                                  total_pt_amount: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pt_amount_paid">Amount Paid</Label>
                            <Input
                              id="pt_amount_paid"
                              type="number"
                              value={ptDetails.amount_paid}
                              onChange={(e) =>
                                setPtDetails({
                                  ...ptDetails,
                                  amount_paid: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pt_balance_amount">
                              Balance Amount
                            </Label>
                            <Input
                              id="pt_balance_amount"
                              type="number"
                              value={ptDetails.balance_amount}
                              onChange={(e) =>
                                setPtDetails({
                                  ...ptDetails,
                                  balance_amount: Number(e.target.value),
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pt_start_date">PT Start Date</Label>
                            <Input
                              id="pt_start_date"
                              type="date"
                              value={ptDetails.pt_start_date}
                              onChange={(e) =>
                                setPtDetails({
                                  ...ptDetails,
                                  pt_start_date: e.target.value,
                                })
                              }
                            />
                          </div>
                          <div className="space-y-2">
                            <Label htmlFor="pt_end_date">PT End Date</Label>
                            <Input
                              id="pt_end_date"
                              type="date"
                              value={ptDetails.pt_end_date}
                              onChange={(e) =>
                                setPtDetails({
                                  ...ptDetails,
                                  pt_end_date: e.target.value,
                                })
                              }
                            />
                          </div>
                        </div>
                      </TabsContent>
                    </Tabs>
                  )}
                </div>

                <div className="space-y-4 border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-semibold">
                      Include Initial Payment
                    </h3>
                    <Switch
                      checked={includePayment}
                      onCheckedChange={setIncludePayment}
                    />
                  </div>
                  {includePayment && (
                    <div className="space-y-4 mt-4">
                      <h4 className="text-sm font-medium">Payment Details</h4>
                      <div className="space-y-2">
                        <Label htmlFor="package-select">Package</Label>
                        <Select
                          value={newMember.selectedPackage || "custom"}
                          onValueChange={handlePackageChange}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a package" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="custom">
                              Custom Package
                            </SelectItem>
                            {packages
                              .filter((pkg) => pkg.isActive)
                              .map((pkg) => (
                                <SelectItem key={pkg.id} value={pkg.id}>
                                  {pkg.name} - ₹{pkg.price}
                                  {pkg.duration_days && (
                                    <span className="text-muted-foreground ml-1">
                                      ({pkg.duration_days} days)
                                    </span>
                                  )}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="joining_date">Joining Date</Label>
                        <Input
                          id="joining_date"
                          type="date"
                          value={newMember.joiningDate}
                          onChange={(e) => {
                            const newJoiningDate = e.target.value;
                            let newPackageEndDate = newMember.packageEndDate;

                            if (
                              newMember.selectedPackage &&
                              newMember.selectedPackage !== "custom"
                            ) {
                              const selectedPackage = packages.find(
                                (pkg) => pkg.id === newMember.selectedPackage
                              );
                              if (selectedPackage) {
                                const startDate = new Date(newJoiningDate);
                                startDate.setDate(
                                  startDate.getDate() +
                                    selectedPackage.duration_days
                                );
                                newPackageEndDate = startDate
                                  .toISOString()
                                  .split("T")[0];
                              }
                            }
                            setNewMember({
                              ...newMember,
                              joiningDate: newJoiningDate,
                              packageEndDate: newPackageEndDate,
                            });
                          }}
                        />
                      </div>
                      {newMember.selectedPackage === "custom" && (
                        <div className="space-y-2">
                          <Label htmlFor="package_end_date">
                            Package End Date
                          </Label>
                          <Input
                            id="package_end_date"
                            type="date"
                            value={newMember.packageEndDate}
                            onChange={(e) =>
                              setNewMember({
                                ...newMember,
                                packageEndDate: e.target.value,
                              })
                            }
                          />
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor="amount">Amount</Label>
                        <div className="relative">
                          <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="amount"
                            type="number"
                            step="0.01"
                            value={newMember.amount}
                            onChange={(e) =>
                              setNewMember({
                                ...newMember,
                                amount: parseFloat(e.target.value) || 0,
                              })
                            }
                            className="pl-8"
                            placeholder="0.00"
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="payment_modes">Payment Mode</Label>
                        <Select
                          value={newMember.paymentMode}
                          onValueChange={(value) =>
                            setNewMember({ ...newMember, paymentMode: value })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select payment mode" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Credit Card">
                              Credit Card
                            </SelectItem>
                            <SelectItem value="Debit Card">
                              Debit Card
                            </SelectItem>
                            <SelectItem value="Bank Transfer">
                              Bank Transfer
                            </SelectItem>
                            <SelectItem value="UPI">UPI</SelectItem>
                            <SelectItem value="Cash">Cash</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="payment_description">Description</Label>
                        <Input
                          id="payment_description"
                          value={newMember.paymentDescription}
                          onChange={(e) =>
                            setNewMember({
                              ...newMember,
                              paymentDescription: e.target.value,
                            })
                          }
                          placeholder="Payment description"
                        />
                      </div>
                    </div>
                  )}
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
                  onClick={handleUnifiedSubmit}
                  disabled={!isFormValid() || addLoading}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {getButtonText()}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </motion.div>

      <motion.div
        className="grid gap-4 md:grid-cols-2 lg:grid-cols-5"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {[
          {
            title: "Active Members",
            value: members.filter((m) => {
              const s = (m.status || "").toLowerCase();
              return s === "active" || s === "complete";
            }).length,
            icon: Users,
            color: "text-green-600",
            filter: "active",
          },
          {
            title: "Checked In",
            value: members.filter(
              (m) => m.is_active && (m.status || "").toLowerCase() !== "done"
            ).length,
            icon: LogIn,
            color: "text-blue-600",
            filter: "checked_in",
          },
          {
            title: "Pending",
            value: members.filter(
              (m) => (m.status || "").toLowerCase() === "pending"
            ).length,
            icon: Users,
            color: "text-orange-600",
            filter: "pending",
          },
          {
            title: "Cancelled",
            value: members.filter((m) =>
              ["cancelled", "done"].includes((m.status || "").toLowerCase())
            ).length,
            icon: Users,
            color: "text-red-600",
            filter: "cancelled",
          },
          {
            title: "With PT",
            value: members.filter((m) => m.personal_trainer).length,
            icon: Users,
            color: "text-purple-600",
            filter: "pt",
          },
        ].map((stat, index) => (
          <motion.div key={stat.title} variants={itemVariants}>
            <Card
              className="cursor-pointer hover:shadow-lg transition-all duration-300 hover:scale-105"
              onClick={() => setStatusFilter(stat.filter)}
            >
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

      <motion.div
        className="flex flex-col sm:flex-row gap-4"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.3 }}
      >
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search members by name, email, or phone..."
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
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="checked_in">Checked In</SelectItem>
            <SelectItem value="checked_out">Checked Out</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Members List</CardTitle>
            <CardDescription>
              Manage all members with enhanced features and payment tracking.
              {sortField && (
                <div className="text-xs text-muted-foreground mt-1">
                  Sorted by:{" "}
                  <span className="font-medium">
                    {sortField.replace(/_/g, " ")}
                  </span>
                  ({sortDirection === "asc" ? "ascending" : "descending"})
                </div>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table className="table-fixed w-full">
              <TableHeader>
                <TableRow>
                  <TableHead
                    className="w-[18%] cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("full_name")}
                  >
                    <div className="flex items-center justify-between">
                      Member
                      <span className="ml-1">{getSortIcon("full_name")}</span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[18%] cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("email")}
                  >
                    <div className="flex items-center justify-between">
                      Contact
                      <span className="ml-1">{getSortIcon("email")}</span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[10%] whitespace-nowrap cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("created_at")}
                  >
                    <div className="flex items-center justify-between">
                      Joined
                      <span className="ml-1">{getSortIcon("created_at")}</span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[12%] whitespace-nowrap cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("date_of_joining")}
                  >
                    <div className="flex items-center justify-between">
                      Start
                      <span className="ml-1">
                        {getSortIcon("date_of_joining")}
                      </span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[12%] whitespace-nowrap cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("package_end_date")}
                  >
                    <div className="flex items-center justify-between">
                      End
                      <span className="ml-1">
                        {getSortIcon("package_end_date")}
                      </span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[10%] cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("balance")}
                  >
                    <div className="flex items-center justify-between">
                      Balance
                      <span className="ml-1">{getSortIcon("balance")}</span>
                    </div>
                  </TableHead>
                  <TableHead
                    className="w-[10%] cursor-pointer hover:bg-muted/50 select-none"
                    onClick={() => handleSort("status")}
                  >
                    <div className="flex items-center justify-between">
                      Status
                      <span className="ml-1">{getSortIcon("status")}</span>
                    </div>
                  </TableHead>
                  <TableHead className="w-[10%]">Attendance</TableHead>
                  <TableHead className="text-right w-[8%]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedMembers.map((member, index) => (
                  <motion.tr
                    key={member.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="hover:bg-muted/50 cursor-pointer"
                    onClick={() => {
                      setDetailsMember(member);
                      setIsDetailsDialogOpen(true);
                    }}
                  >
                    <TableCell className="font-medium">
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarFallback className="bg-gray-200 text-gray-800 font-bold">
                            {member.full_name.charAt(0).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium max-w-[180px] truncate">
                            {member.full_name}
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center gap-2">
                            {member.gender}
                            {member.personal_trainer && (
                              <Badge variant="outline" className="text-xs">
                                PT:{" "}
                                {(() => {
                                  if (
                                    member.personal_trainer &&
                                    Array.isArray(trainers)
                                  ) {
                                    const foundTrainer = trainers.find(
                                      (t) => t.id === member.personal_trainer
                                    );
                                    if (foundTrainer) {
                                      return `${foundTrainer.first_name}${
                                        foundTrainer.last_name
                                          ? ` ${foundTrainer.last_name}`
                                          : ""
                                      }`;
                                    }
                                  }
                                  return (
                                    member.personal_trainer_name ||
                                    "Not Assigned"
                                  );
                                })()}
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm max-w-[200px] truncate whitespace-nowrap">
                          <Mail className="mr-1 h-3 w-3" />
                          <span className="truncate">{member.email}</span>
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground max-w-[200px] truncate whitespace-nowrap">
                          <Phone className="mr-1 h-3 w-3" />
                          <span className="truncate">{member.phone}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        {member.created_at
                          ? new Date(member.created_at).toLocaleDateString()
                          : "-"}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        {member.date_of_joining || member.package_start_date
                          ? new Date(
                              member.date_of_joining ||
                                member.package_start_date
                            ).toLocaleDateString()
                          : "-"}
                      </div>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <div className="text-sm flex items-center">
                        <Calendar className="mr-1 h-3 w-3" />
                        {member.package_end_date
                          ? new Date(
                              member.package_end_date
                            ).toLocaleDateString()
                          : "-"}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <IndianRupee className="mr-1 h-3 w-3" />
                          {(member.balance || 0).toFixed(2)}
                        </div>
                        {
                          <div
                            className="text-xs text-muted-foreground"
                            suppressHydrationWarning
                          >
                            Membership:{" "}
                            {mounted
                              ? formatINR(member.amount_paid || 0)
                              : formatINR(0)}
                          </div>
                        }
                      </div>
                    </TableCell>
                    <TableCell>
                      {(() => {
                        const statusLc = (member.status || "").toLowerCase();
                        const text = statusLc
                          ? statusLc.charAt(0).toUpperCase() + statusLc.slice(1)
                          : "Unknown";
                        let cls = "";
                        switch (statusLc) {
                          case "done":
                            cls =
                              "bg-emerald-100 text-emerald-700 border-emerald-200";
                            break;
                          case "active":
                            cls = "bg-blue-100 text-blue-700 border-blue-200";
                            break;
                          case "complete":
                            cls =
                              "bg-amber-100 text-amber-700 border-amber-200";
                            break;
                          case "pending":
                            cls =
                              "bg-orange-100 text-orange-700 border-orange-200";
                            break;
                          case "cancelled":
                            cls = "bg-rose-100 text-rose-700 border-rose-200";
                            break;
                          default:
                            cls = "bg-gray-100 text-gray-700 border-gray-200";
                        }
                        return (
                          <Badge variant="outline" className={cls}>
                            {text}
                          </Badge>
                        );
                      })()}
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex flex-col items-start gap-2">
                        {(() => {
                          const isDone =
                            (member.status || "").toLowerCase() === "done";
                          const isActive = !isDone && !!member.is_active;
                          const baseCls =
                            " h-auto px-2.5 py-0.5 text-xs rounded-full leading-none inline-flex items-center";
                          const cls = isDone
                            ? "border-gray-200 text-gray-400 bg-gray-50 cursor-not-allowed" +
                              baseCls
                            : (isActive
                                ? "border-rose-200 text-rose-700 hover:bg-rose-50"
                                : "border-emerald-200 text-emerald-700 hover:bg-emerald-50") +
                              baseCls;
                          return (
                            <Button
                              variant="outline"
                              className={cls}
                              disabled={isDone}
                              onClick={async (e) => {
                                e.stopPropagation();
                                if (isDone) return;
                                await handleToggleCheckIn(member);
                              }}
                            >
                              {isActive ? (
                                <LogOut className="h-3 w-3" />
                              ) : (
                                <LogIn className="h-3 w-3" />
                              )}
                              {isActive ? "Check Out" : "Check In"}
                            </Button>
                          );
                        })()}
                      </div>
                    </TableCell>
                    <TableCell
                      className="text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-end gap-2">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleEditMember(member)}
                            >
                              <Edit className="mr-2 h-4 w-4" />
                              Edit Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => handleViewHistory(member)}
                            >
                              <History className="mr-2 h-4 w-4" />
                              View History
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleDeleteMember(member.id)}
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Remove Member
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </motion.tr>
                ))}
              </TableBody>
            </Table>
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                {filteredMembers.length === 0 ? (
                  <span>No members</span>
                ) : (
                  <span>
                    Showing {pageIndexStart + 1}-
                    {Math.min(
                      pageIndexStart + pageSize,
                      filteredMembers.length
                    )}{" "}
                    of {filteredMembers.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Edit Member Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Member</DialogTitle>
            <DialogDescription>
              Update member profile information and details.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-full_name">Full Name *</Label>
                <Input
                  id="edit-full_name"
                  value={editMember.full_name}
                  onChange={(e) =>
                    setEditMember({ ...editMember, full_name: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email *</Label>
                <Input
                  id="edit-email"
                  type="email"
                  value={editMember.email}
                  onChange={(e) =>
                    setEditMember({ ...editMember, email: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone *</Label>
                <PhoneInput
                  placeholder="Enter phone number"
                  value={editMember.phone}
                  onChange={(value) =>
                    setEditMember({ ...editMember, phone: value || "" })
                  }
                  defaultCountry="IN"
                  international
                  countryCallingCodeEditable={false}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                />
                {editMember.phone && !isValidPhoneNumber(editMember.phone) && (
                  <p className="text-sm text-red-600">
                    Please enter a valid phone number
                  </p>
                )}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-gender">Gender *</Label>
                <Select
                  value={editMember.gender}
                  onValueChange={(value) =>
                    setEditMember({ ...editMember, gender: value })
                  }
                >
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
                <Label htmlFor="edit-date_of_birth">Date of Birth *</Label>
                <Input
                  id="edit-date_of_birth"
                  type="date"
                  value={editMember.date_of_birth}
                  onChange={(e) =>
                    setEditMember({
                      ...editMember,
                      date_of_birth: e.target.value,
                    })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-weight">Weight (kg) - Optional</Label>
                <div className="relative">
                  <Weight className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-weight"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editMember.weight || ""}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setEditMember({
                        ...editMember,
                        weight: value >= 0 ? value : 0,
                      });
                    }}
                    className="pl-8"
                    placeholder="70"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-height">Height (cm) - Optional</Label>
                <div className="relative">
                  <Ruler className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="edit-height"
                    type="number"
                    min="0"
                    step="0.1"
                    value={editMember.height || ""}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setEditMember({
                        ...editMember,
                        height: value >= 0 ? value : 0,
                      });
                    }}
                    className="pl-8"
                    placeholder="175"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-balance">Current Balance</Label>
                <Input
                  id="edit-balance"
                  type="number"
                  step="0.01"
                  value={editMember.balance}
                  onChange={(e) =>
                    setEditMember({
                      ...editMember,
                      balance: Number(e.target.value),
                    })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-personal_trainer">Personal Trainer</Label>
                <div className="grid grid-cols-1 gap-4">
                  <Select
                    value={editMember.personal_trainer_opted ? "true" : "false"}
                    onValueChange={(value) =>
                      setEditMember({
                        ...editMember,
                        personal_trainer_opted: value === "true",
                        personal_trainer_uuid:
                          value === "false"
                            ? ""
                            : editMember.personal_trainer_uuid,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select option" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                  {editMember.personal_trainer_opted && (
                    <Select
                      value={editMember.personal_trainer_uuid || ""}
                      onValueChange={(value) =>
                        setEditMember({
                          ...editMember,
                          personal_trainer_uuid:
                            value === "no_trainers" ? "" : value,
                        })
                      }
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select trainer" />
                      </SelectTrigger>
                      <SelectContent>
                        {trainers.length > 0 ? (
                          trainers.map((trainer) => (
                            <SelectItem key={trainer.id} value={trainer.id}>
                              {trainer.first_name}
                              {trainer.last_name ? ` ${trainer.last_name}` : ""}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="no_trainers" disabled>
                            No trainers available
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Emergency Contact</h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="emergency-name">Name</Label>
                  <Input
                    id="emergency-name"
                    value={editMember.emergency_contact.name}
                    onChange={(e) =>
                      setEditMember({
                        ...editMember,
                        emergency_contact: {
                          ...editMember.emergency_contact,
                          name: e.target.value,
                        },
                      })
                    }
                    placeholder="Emergency contact name"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency-phone">Phone</Label>
                  <PhoneInput
                    placeholder="Emergency contact phone"
                    value={editMember.emergency_contact.phone}
                    onChange={(value) =>
                      setEditMember({
                        ...editMember,
                        emergency_contact: {
                          ...editMember.emergency_contact,
                          phone: value || "",
                        },
                      })
                    }
                    defaultCountry="IN"
                    international
                    countryCallingCodeEditable={false}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  {editMember.emergency_contact.phone &&
                    !isValidPhoneNumber(editMember.emergency_contact.phone) && (
                      <p className="text-sm text-red-600">
                        Please enter a valid phone number
                      </p>
                    )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="emergency-relationship">Relationship</Label>
                  <Input
                    id="emergency-relationship"
                    value={editMember.emergency_contact.relationship}
                    onChange={(e) =>
                      setEditMember({
                        ...editMember,
                        emergency_contact: {
                          ...editMember.emergency_contact,
                          relationship: e.target.value,
                        },
                      })
                    }
                    placeholder="Relationship"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <h4 className="text-sm font-medium">Government ID</h4>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-govt_id_type">ID Type</Label>
                  <Select
                    value={editMember.govt_id_type}
                    onValueChange={(value) =>
                      setEditMember({ ...editMember, govt_id_type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select ID type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Aadhar">Aadhar</SelectItem>
                      <SelectItem value="PAN">PAN</SelectItem>
                      <SelectItem value="Driving License">
                        Driving License
                      </SelectItem>
                      <SelectItem value="Passport">Passport</SelectItem>
                      <SelectItem value="Voter ID">Voter ID</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="edit-govt_id_num">ID Number</Label>
                  <Input
                    id="edit-govt_id_num"
                    value={editMember.govt_id_num}
                    onChange={(e) =>
                      setEditMember({
                        ...editMember,
                        govt_id_num: e.target.value,
                      })
                    }
                    placeholder="Government ID number"
                  />
                </div>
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
              onClick={handleUpdateMember}
              disabled={
                editLoading ||
                !editMember.full_name ||
                !editMember.email ||
                !editMember.phone ||
                !editMember.gender ||
                !editMember.date_of_birth
              }
              className="bg-blue-600 hover:bg-blue-700"
            >
              {editLoading ? "Updating..." : "Update Member"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Member Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Member Details</DialogTitle>
            <DialogDescription>
              Full profile of {detailsMember?.full_name}
            </DialogDescription>
          </DialogHeader>
          {detailsMember &&
            (() => {
              let emergencyContact = detailsMember.emergency_contact;
              if (typeof emergencyContact === "string") {
                try {
                  emergencyContact = JSON.parse(emergencyContact);
                } catch {
                  emergencyContact = { name: "", phone: "", relationship: "" };
                }
              }
              return (
                <div className="grid gap-4 py-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Full Name</Label>
                      <Input value={detailsMember.full_name} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Email</Label>
                      <Input value={detailsMember.email} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Phone</Label>
                      <Input value={detailsMember.phone} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Gender</Label>
                      <Input value={detailsMember.gender} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Date of Birth</Label>
                      <Input value={detailsMember.date_of_birth} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Weight (kg)</Label>
                      <Input value={detailsMember.weight} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Height (cm)</Label>
                      <Input value={detailsMember.height} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Membership Paid</Label>
                      <Input value={detailsMember.amount_paid} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Current Balance</Label>
                      <Input value={detailsMember.balance} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Package End Date</Label>
                      <Input value={detailsMember.package_end_date} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Status</Label>
                      <Input value={detailsMember.status} readOnly />
                    </div>
                    <div className="space-y-2">
                      <Label>Personal Trainer</Label>
                      <Input
                        value={
                          detailsMember.personal_trainer
                            ? detailsMember.personal_trainer_name || "Yes"
                            : "No"
                        }
                        readOnly
                      />
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Emergency Contact</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>Name</Label>
                        <Input value={emergencyContact?.name || ""} readOnly />
                      </div>
                      <div className="space-y-2">
                        <Label>Phone</Label>
                        <Input value={emergencyContact?.phone || ""} readOnly />
                      </div>
                      <div className="space-y-2">
                        <Label>Relationship</Label>
                        <Input
                          value={emergencyContact?.relationship || ""}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">Government ID</h4>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>ID Type</Label>
                        <Input
                          value={detailsMember.govt_id_type || ""}
                          readOnly
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>ID Number</Label>
                        <Input
                          value={detailsMember.govt_id_num || ""}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                  <div className="space-y-4">
                    <h4 className="text-sm font-medium">
                      Additional Information
                    </h4>
                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-2">
                        <Label>Address</Label>
                        <Textarea
                          value={detailsMember.address || ""}
                          readOnly
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>Notes</Label>
                        <Textarea value={detailsMember.notes || ""} readOnly />
                      </div>
                      <div className="space-y-2">
                        <Label>Blood Group</Label>
                        <Input
                          value={detailsMember.blood_group || ""}
                          readOnly
                        />
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={() => setIsDetailsDialogOpen(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
