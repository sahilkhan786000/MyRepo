"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  CreditCard,
  Search,
  MoreHorizontal,
  Eye,
  Download,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Filter,
  Receipt,
  Plus,
  TrendingUp,
  X,
  IndianRupee,
} from "lucide-react";
import PhoneInput, { isValidPhoneNumber } from "react-phone-number-input";
import "react-phone-number-input/style.css";
import { usePaymentStore } from "@/lib/store";
import { useSearchParams } from "next/navigation";
import { toast } from "sonner";

// Removed MemberRevenue interface

// Updated interface to include package_name from API
interface Payment {
  id: string;
  payment_id: string;
  member_id: string;
  member_name: string;
  mobile_number: string;
  package_id: string | null;
  package_name?: string; // Added package_name field
  activity_id: string | null;
  activity_name?: string;
  amount: number;
  direction: "credit" | "debit" | "balance";
  payment_modes: string | null;
  payment_date: string;
  created_on: string;
  description: string | null;
  owner_id: string;
  joining_date: string | null;
  due_date: string | null;
  mark: boolean;
  status: string;
}

// Updated interface to include payment_id for Pay Balance
interface NewPayment {
  mobile_number: string;
  package_id: string | null | "custom";
  amount: number;
  payment_modes: string;
  direction: "credit" | "debit" | "pay_balance";
  joining_date: string | null;
  due_date: string | null;
  description: string;
  payment_id?: string | null; // For Pay Balance option
}

// Package interface from file 2
interface Package {
  id: string;
  name: string;
  price: number;
  duration_days: number;
  is_active: boolean;
  activities_included?: string | null;
  created_at?: string;
  description?: string | null;
  notification_sent?: boolean;
  owner_id?: string;
  responses?: any[];
  subscribers?: number;
  timing?: string | null;
  weekdays?: string[];
}

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loadingPayments, setLoadingPayments] = useState(true);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);

  // Avoid SSR/CSR currency text mismatches
  const [mounted, setMounted] = useState(false);
  const formatINR = (n: number) =>
    `₹${Number(n || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  // Added package state from file 2
  const [packages, setPackages] = useState<Package[]>([]);
  const [loadingPackages, setLoadingPackages] = useState(false);
  const [packagesError, setPackagesError] = useState<string | null>(null);

  // Removed Member revenue state
  const [members, setMembers] = useState<any[]>([]);
  const [phoneSuggestions, setPhoneSuggestions] = useState<any[]>([]);
  const [showPhoneSuggestions, setShowPhoneSuggestions] = useState(false);
  const [selectedMember, setSelectedMember] = useState<any>(null);

  // New state for Pay Balance feature
  const [memberBalance, setMemberBalance] = useState<number>(0);
  const [memberPreviousPayments, setMemberPreviousPayments] = useState<
    Payment[]
  >([]);
  const [loadingMemberData, setLoadingMemberData] = useState(false);

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentModeFilter, setPaymentModeFilter] = useState("all");
  const [isAddPaymentDialogOpen, setIsAddPaymentDialogOpen] = useState(false);
  const [addingPayment, setAddingPayment] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null);
  const [isViewDetailsDialogOpen, setIsViewDetailsDialogOpen] = useState(false);
  const searchParams = useSearchParams();
  const memberParam = searchParams.get("member");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize: number = 10;

  // Payment store selectors
  const {
    setPayments: setStorePayments,
    getMonthlyRevenue,
    getPendingAmount,
  } = usePaymentStore();

  // Updated newPayment state with pay_balance option
  const [newPayment, setNewPayment] = useState<NewPayment>({
    mobile_number: "",
    package_id: null,
    amount: 0,
    payment_modes: "Cash",
    direction: "credit",
    due_date: null,
    joining_date: new Date().toISOString().split("T")[0],
    description: "",
    payment_id: null,
  });

  const fetchMemberData = async (phoneNumber: string) => {
    if (!phoneNumber) return;

    setLoadingMemberData(true);
    try {
      const memberResponse = await fetch(
        `/api/members?phone=${encodeURIComponent(phoneNumber)}`
      );
      if (!memberResponse.ok) {
        throw new Error("Failed to fetch member data");
      }
      const memberResult = await memberResponse.json();
      const memberData = memberResult.data || [];

      const normalize = (val: string | null | undefined) =>
        val ? val.replace(/\D/g, "") : "";
      const searchPhone = normalize(phoneNumber);
      const last10 = (s: string) => (s.length > 10 ? s.slice(-10) : s);

      const member = memberData.find((m: any) => {
        const memberPhone = normalize(m.phone);
        return (
          memberPhone === searchPhone ||
          last10(memberPhone) === last10(searchPhone)
        );
      });

      const balance = member ? member.balance || 0 : 0;
      setMemberBalance(balance);

      const memberPayments = payments.filter((payment) => {
        const paymentPhone = normalize(payment.mobile_number);
        const phoneMatch =
          paymentPhone === searchPhone ||
          last10(paymentPhone) === last10(searchPhone);

        return phoneMatch && payment.direction !== "balance";
      });

      const sortedPayments = memberPayments
        .sort(
          (a, b) =>
            new Date(b.created_on).getTime() - new Date(a.created_on).getTime()
        )
        .slice(0, 5);

      setMemberPreviousPayments(sortedPayments);
    } catch (error) {
      console.error("Error fetching member data:", error);
      setMemberBalance(0);
      setMemberPreviousPayments([]);
    } finally {
      setLoadingMemberData(false);
    }
  };

  const handlePhoneInputChange = (value: string | undefined) => {
    const phoneValue = value || "";
    setNewPayment({ ...newPayment, mobile_number: phoneValue });

    if (phoneValue && phoneValue.length >= 3) {
      const filtered = members
        .filter(
          (member) =>
            member.phone?.includes(phoneValue) ||
            member.full_name?.toLowerCase().includes(phoneValue.toLowerCase())
        )
        .slice(0, 5);
      setPhoneSuggestions(filtered);
      setShowPhoneSuggestions(filtered.length > 0);

      if (newPayment.direction === "pay_balance" && phoneValue.length >= 10) {
        fetchMemberData(phoneValue);
      }
    } else {
      setShowPhoneSuggestions(false);
      if (newPayment.direction === "pay_balance") {
        setMemberBalance(0);
        setMemberPreviousPayments([]);
      }
    }
  };

  const fetchPayments = async () => {
    setLoadingPayments(true);
    setPaymentsError(null);

    try {
      const response = await fetch("/api/payments", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Payments API response:", result);

      const paymentsData = result.data || result.payments || result || [];
      setPayments(paymentsData);
      setStorePayments(paymentsData);
    } catch (error) {
      console.error("Error fetching payments:", error);
      setPaymentsError(
        error instanceof Error ? error.message : "Failed to fetch payments"
      );
      setPayments([]);
    } finally {
      setLoadingPayments(false);
    }
  };

  const fetchPackages = async () => {
    setLoadingPackages(true);
    setPackagesError(null);

    try {
      const response = await fetch("/api/packages", {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const result = await response.json();
      console.log("Packages API response:", result);

      const packageData = result.data || result.packages || result || [];
      const activePackages = packageData.filter(
        (pkg: Package) => pkg.is_active
      );
      setPackages(activePackages);
    } catch (error) {
      console.error("Error fetching packages:", error);
      setPackagesError(
        error instanceof Error ? error.message : "Failed to fetch packages"
      );
      setPackages([]);
    } finally {
      setLoadingPackages(false);
    }
  };

  const fetchMembers = async () => {
    try {
      const response = await fetch("/api/members");
      if (!response.ok)
        throw new Error(`HTTP error! status: ${response.status}`);
      const result = await response.json();
      setMembers(result.data || []);
    } catch (error) {
      console.error("Error fetching members:", error);
      setMembers([]);
    }
  };

  // Removed fetchMemberRevenue function to separate PT payment logic

  useEffect(() => {
    const initializeData = async () => {
      setMounted(true);

      await Promise.all([
        // Removed fetchMemberRevenue() call
        fetchPackages(),
        fetchPayments(),
        fetchMembers(),
      ]);
    };

    initializeData();
  }, []);

  useEffect(() => {
    const handleClickOutside = () => setShowPhoneSuggestions(false);
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, []);

  const handleViewDetails = (payment: Payment) => {
    setSelectedPayment(payment);
    setIsViewDetailsDialogOpen(true);
  };

  const filteredPayments = payments.filter((payment) => {
    const matchesSearch =
      payment.member_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      payment.mobile_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (payment.description &&
        payment.description.toLowerCase().includes(searchTerm.toLowerCase()));

    const matchesPaymentMode =
      paymentModeFilter === "all" ||
      (payment.payment_modes &&
        payment.payment_modes.toLowerCase() ===
          paymentModeFilter.toLowerCase());

    const matchesStatus =
      statusFilter === "all" ||
      payment.status.toLowerCase() === statusFilter.toLowerCase();

    const normalize = (val: string | null | undefined) =>
      val ? val.replace(/\D/g, "") : "";
    const a = normalize(payment.mobile_number);
    const b = normalize(memberParam);
    const last10 = (s: string) => (s.length > 10 ? s.slice(-10) : s);
    const matchesMember = !memberParam || a === b || last10(a) === last10(b);

    return (
      matchesSearch && matchesPaymentMode && matchesStatus && matchesMember
    );
  });

  useEffect(() => {
    setCurrentPage(1);
  }, [
    searchTerm,
    statusFilter,
    paymentModeFilter,
    memberParam,
    payments.length,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPayments.length / pageSize));
  const pageIndexStart = (currentPage - 1) * pageSize;
  const paginatedPayments = filteredPayments.slice(
    pageIndexStart,
    pageIndexStart + pageSize
  );

  const getStatusColor = (status: string): string => {
    switch (status.toLowerCase()) {
      case "done":
        return "bg-green-100 text-green-800 border-green-200";
      case "complete":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "active":
        return "bg-orange-100 text-orange-800 border-orange-200";
      case "pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getPaymentModeColor = (mode: string): string => {
    const colors: Record<string, string> = {
      "Credit Card": "bg-blue-100 text-blue-800 border-blue-200",
      "Debit Card": "bg-purple-100 text-purple-800 border-purple-200",
      "Bank Transfer": "bg-green-100 text-green-800 border-green-200",
      UPI: "bg-orange-100 text-orange-800 border-orange-200",
      Cash: "bg-gray-100 text-gray-800 border-gray-200",
    };
    return colors[mode] || "bg-gray-100 text-gray-800 border-gray-200";
  };

  const getPackageColor = (packageName: string): string => {
    const colors: Record<string, string> = {};
    return (
      colors[packageName] || "bg-purple-100 text-purple-800 border-purple-200"
    );
  };

  const getDirectionColor = (direction: string): string => {
    if (direction === "credit") {
      return "bg-green-100 text-green-800 border-green-200";
    } else if (direction === "balance") {
      return "bg-yellow-100 text-yellow-800 border-yellow-200";
    } else {
      return "bg-red-100 text-red-800 border-red-200";
    }
  };

  const shouldDisableMarkAsPaid = (payment: Payment): boolean => {
    const status = payment.status.toLowerCase();
    return payment.mark || status === "active" || status === "done";
  };

  const shouldDisableCancel = (payment: Payment): boolean => {
    const status = payment.status.toLowerCase();
    return payment.mark || status === "done";
  };

  const handleCancel = async (payment: Payment) => {
    try {
      const response = await fetch("/api/payments", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id: payment.id,
          action: "cancel",
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to cancel payment");
      }

      const result = await response.json();

      if (result.error) {
        throw new Error(result.error);
      }

      toast.success("Payment cancelled successfully");
      fetchPayments();
    } catch (error) {
      console.error("Error cancelling payment:", error);
      toast.error("Failed to cancel payment");
    }
  };

  const getTotalRevenue = (): number => {
    return payments
      .filter((p) => p.direction === "credit")
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const getFutureRevenue = (): number => {
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    const targetMonth = nextMonth.getMonth();
    const targetYear = nextMonth.getFullYear();

    return payments
      .filter((p) => {
        if (p.direction !== "credit" || !p.due_date) return false;
        const dueDate = new Date(p.due_date);
        return (
          dueDate.getMonth() === targetMonth &&
          dueDate.getFullYear() === targetYear
        );
      })
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const getTotalBalance = (): number => {
    return payments
      .filter((p) => !p.mark)
      .reduce((sum, p) => sum + p.amount, 0);
  };

  const handleDirectionChange = (
    direction: "credit" | "debit" | "pay_balance"
  ) => {
    setNewPayment({
      ...newPayment,
      direction,
      package_id: direction === "credit" ? newPayment.package_id : null,
      joining_date:
        direction === "credit"
          ? newPayment.joining_date || new Date().toISOString().split("T")[0]
          : null,
      amount: direction === "credit" ? newPayment.amount : 0,
      payment_id: direction === "pay_balance" ? null : undefined,
      payment_modes:
        direction === "pay_balance" ? "Cash" : newPayment.payment_modes,
      description: direction === "pay_balance" ? "" : newPayment.description,
    });

    if (direction !== "pay_balance") {
      setMemberBalance(0);
      setMemberPreviousPayments([]);
    } else if (
      newPayment.mobile_number &&
      newPayment.mobile_number.length >= 10
    ) {
      fetchMemberData(newPayment.mobile_number);
    }
  };

  const handlePackageChange = (value: string) => {
    const packageId = value === "custom" ? "custom" : value;
    const selectedPackage = packages.find((pkg) => pkg.id === packageId);

    let newAmount = newPayment.amount;
    let newDueDate = newPayment.due_date;

    if (selectedPackage) {
      newAmount = selectedPackage.price;
      // Calculate due date based on package duration
      if (newPayment.joining_date) {
        const startDate = new Date(newPayment.joining_date);
        startDate.setDate(startDate.getDate() + selectedPackage.duration_days);
        newDueDate = startDate.toISOString().split("T")[0];
      }
    } else if (packageId === "custom") {
      newAmount = 0;
      newDueDate = null; // Clear due date for manual entry
    }

    setNewPayment({
      ...newPayment,
      package_id: packageId,
      amount: newAmount,
      due_date: newDueDate,
    });
  };

  const handleAddPayment = async (): Promise<void> => {
    setAddingPayment(true);
    try {
      const paymentPayload = {
        ...newPayment,
        direction:
          newPayment.direction === "pay_balance"
            ? "balance"
            : newPayment.direction,
        package_id:
          newPayment.package_id === "custom" ? null : newPayment.package_id,
      };

      const response = await fetch("/api/payments/manual", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(paymentPayload),
      });

      if (!response.ok) {
        throw new Error("Failed to add payment");
      }

      const result = await response.json();

      if (result.error) {
        throw new Error(result.error);
      }

      fetchPayments();

      setNewPayment({
        mobile_number: "",
        package_id: null,
        amount: 0,
        payment_modes: "Cash",
        direction: "credit",
        due_date: null,
        joining_date: new Date().toISOString().split("T")[0],
        description: "",
        payment_id: null,
      });

      setSelectedMember(null);
      setMemberBalance(0);
      setMemberPreviousPayments([]);

      setIsAddPaymentDialogOpen(false);

      const selectedPaymentData = memberPreviousPayments.find(
        (p) => p.id === newPayment.payment_id
      );
      const amount = selectedPaymentData?.amount || newPayment.amount;
      toast.success(`Payment of ₹${amount} has been recorded successfully!`);
    } catch (error) {
      console.error("Error adding payment:", error);
      toast.error("Failed to add payment record");
    } finally {
      setAddingPayment(false);
    }
  };

  const statCards = [
    {
      title: "Total Revenue",
      value: mounted ? formatINR(getTotalRevenue()) : formatINR(0),
      icon: IndianRupee,
      color: "text-green-600",
    },
    {
      title: "Monthly Revenue",
      value: mounted ? formatINR(getMonthlyRevenue()) : formatINR(0),
      icon: Calendar,
      color: "text-blue-600",
    },
    {
      title: "Future Revenue",
      value: mounted ? formatINR(getFutureRevenue()) : formatINR(0),
      icon: TrendingUp,
      color: "text-purple-600",
    },
    {
      title: "Pending Payments",
      value: mounted ? formatINR(getPendingAmount()) : formatINR(0),
      icon: AlertTriangle,
      color: "text-yellow-600",
    },
  ];

  const handleMarkAsPaid = async (payment: Payment) => {
    try {
      if (payment.description === "PT session Fee") {
        const response = await fetch("/api/payments", {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            id: payment.id,
            action: "cancel",
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to mark payment as paid");
        }

        const result = await response.json();
        toast.success("Payment marked as paid successfully");
      } else {
        const response = await fetch("/api/payments", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payment),
        });

        if (!response.ok) {
          throw new Error("Failed to mark payment as paid");
        }

        const result = await response.json();
        toast.success("Payment marked as paid successfully");
      }
      fetchPayments();
    } catch (error) {
      console.error("Error marking payment as paid:", error);
      toast.error("Error marking payment as paid");
    }
  };

  return (
    <div className="flex-1 space-y-4 p-4 md:p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Payments</h2>
          <p className="text-muted-foreground">
            Track payments, invoices, and revenue with balance management
          </p>
        </div>
        <div className="flex gap-2">
          <Dialog
            open={isAddPaymentDialogOpen}
            onOpenChange={setIsAddPaymentDialogOpen}
          >
            <DialogTrigger asChild>
              <Button
                variant="outline"
                className="text-green-600 hover:text-green-700 bg-transparent"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Payment
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>Add Payment History Manually</DialogTitle>
                <DialogDescription>
                  Record a payment transaction manually
                  {selectedMember
                    ? ` for ${
                        selectedMember.full_name ||
                        selectedMember.first_name +
                          " " +
                          (selectedMember.last_name || "")
                      }`
                    : ""}
                  .
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="mobile_number" className="text-right">
                    Mobile Number*
                  </Label>
                  <div className="col-span-3 relative">
                    <PhoneInput
                      placeholder="Enter mobile number"
                      value={newPayment.mobile_number}
                      onChange={handlePhoneInputChange}
                      defaultCountry="IN"
                      international
                      countryCallingCodeEditable={false}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />

                    {showPhoneSuggestions && (
                      <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-40 overflow-y-auto">
                        {phoneSuggestions.map((member) => (
                          <div
                            key={member.id}
                            className="px-3 py-2 hover:bg-gray-100 cursor-pointer text-sm"
                            onClick={() => {
                              setNewPayment({
                                ...newPayment,
                                mobile_number: member.phone,
                              });
                              setSelectedMember(member);
                              setShowPhoneSuggestions(false);

                              if (newPayment.direction === "pay_balance") {
                                fetchMemberData(member.phone);
                              }
                            }}
                          >
                            <div className="font-medium">
                              {member.full_name ||
                                member.first_name +
                                  " " +
                                  (member.last_name || "")}
                            </div>
                            <div className="text-gray-500">{member.phone}</div>
                          </div>
                        ))}
                      </div>
                    )}

                    {newPayment.mobile_number &&
                      !isValidPhoneNumber(newPayment.mobile_number) && (
                        <p className="text-sm text-red-600 mt-1">
                          Please enter a valid phone number
                        </p>
                      )}
                  </div>
                </div>

                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="direction" className="text-right">
                    Direction*
                  </Label>
                  <Select
                    value={newPayment.direction}
                    onValueChange={handleDirectionChange}
                  >
                    <SelectTrigger className="col-span-3">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="credit">
                        Credit (Payment Received)
                      </SelectItem>
                      <SelectItem value="debit">
                        Debit (Refund/Payment Out)
                      </SelectItem>
                      <SelectItem value="pay_balance">Pay Balance</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {newPayment.direction === "pay_balance" && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label className="text-right">Member Balance</Label>
                    <div className="col-span-3 p-2 bg-gray-50 rounded border">
                      <div className="flex items-center">
                        <span className="font-medium text-green-600">
                          {loadingMemberData
                            ? "Loading..."
                            : formatINR(memberBalance)}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {newPayment.direction === "pay_balance" &&
                  memberPreviousPayments.length > 0 && (
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="payment_id" className="text-right">
                        Select Payment*
                      </Label>
                      <Select
                        value={newPayment.payment_id || ""}
                        onValueChange={(value) => {
                          const selectedPayment = memberPreviousPayments.find(
                            (p) => p.id === value
                          );
                          setNewPayment({
                            ...newPayment,
                            payment_id: value,
                            amount: selectedPayment
                              ? selectedPayment.amount
                              : 0,
                            description: selectedPayment
                              ? `Payment for ${
                                  selectedPayment.description ||
                                  "Previous balance"
                                }`
                              : "",
                          });
                        }}
                      >
                        <SelectTrigger className="col-span-3">
                          <SelectValue placeholder="Select a previous payment to pay balance" />
                        </SelectTrigger>
                        <SelectContent>
                          {memberPreviousPayments.map((payment) => (
                            <SelectItem key={payment.id} value={payment.id}>
                              <div className="flex flex-col">
                                <span>
                                  ₹{payment.amount} - {payment.status}
                                </span>
                                <span className="text-xs text-muted-foreground">
                                  {new Date(
                                    payment.created_on
                                  ).toLocaleDateString()}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                {newPayment.direction === "pay_balance" &&
                  newPayment.mobile_number &&
                  memberPreviousPayments.length === 0 &&
                  !loadingMemberData && (
                    <div className="grid grid-cols-4 items-center gap-4">
                      <div className="col-span-4 p-3 bg-yellow-50 border border-yellow-200 rounded text-center">
                        <p className="text-sm text-yellow-800">
                          No previous payments found for this member.
                        </p>
                      </div>
                    </div>
                  )}

                {newPayment.direction === "credit" && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="package_id" className="text-right">
                      Package
                    </Label>
                    <Select
                      value={newPayment.package_id || "custom"}
                      onValueChange={handlePackageChange}
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue
                          placeholder={
                            loadingPackages
                              ? "Loading packages..."
                              : packagesError
                              ? "Error loading packages"
                              : "Select package"
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="custom">Custom Package</SelectItem>
                        {!loadingPackages &&
                          !packagesError &&
                          packages.map((pkg) => (
                            <SelectItem key={pkg.id} value={pkg.id}>
                              {pkg.name} - ₹{pkg.price}
                            </SelectItem>
                          ))}
                        {packagesError && (
                          <SelectItem value="error" disabled>
                            Error: {packagesError}
                          </SelectItem>
                        )}
                        {!loadingPackages &&
                          !packagesError &&
                          packages.length === 0 && (
                            <SelectItem value="empty" disabled>
                              No packages available
                            </SelectItem>
                          )}
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {newPayment.direction === "credit" && (
                  <>
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="joining_date" className="text-right">
                        Joining Date
                      </Label>
                      <Input
                        id="joining_date"
                        type="date"
                        value={newPayment.joining_date || ""}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            joining_date: e.target.value || null,
                          })
                        }
                        className="col-span-3"
                      />
                    </div>
                    {newPayment.package_id === "custom" && (
                      <div className="grid grid-cols-4 items-center gap-4">
                        <Label htmlFor="due_date" className="text-right">
                          End Date
                        </Label>
                        <Input
                          id="due_date"
                          type="date"
                          value={newPayment.due_date || ""}
                          onChange={(e) =>
                            setNewPayment({
                              ...newPayment,
                              due_date: e.target.value || null,
                            })
                          }
                          className="col-span-3"
                        />
                      </div>
                    )}
                  </>
                )}

                {newPayment.direction !== "pay_balance" && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="amount" className="text-right">
                      Amount
                    </Label>
                    <div className="relative col-span-3">
                      <IndianRupee className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="amount"
                        type="number"
                        step="0.01"
                        value={newPayment.amount}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            amount: parseFloat(e.target.value) || 0,
                          })
                        }
                        className="pl-8"
                        placeholder="0.00"
                      />
                    </div>
                  </div>
                )}

                {(newPayment.direction !== "pay_balance" ||
                  newPayment.payment_id) && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="payment_modes" className="text-right">
                      Payment Mode
                    </Label>
                    <Select
                      value={newPayment.payment_modes}
                      onValueChange={(value) =>
                        setNewPayment({ ...newPayment, payment_modes: value })
                      }
                    >
                      <SelectTrigger className="col-span-3">
                        <SelectValue placeholder="Select payment mode" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Credit Card">Credit Card</SelectItem>
                        <SelectItem value="Debit Card">Debit Card</SelectItem>
                        <SelectItem value="Bank Transfer">
                          Bank Transfer
                        </SelectItem>
                        <SelectItem value="UPI">UPI</SelectItem>
                        <SelectItem value="Cash">Cash</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                {newPayment.direction !== "pay_balance" && (
                  <div className="grid grid-cols-4 items-center gap-4">
                    <Label htmlFor="description" className="text-right">
                      Description
                    </Label>
                    <Input
                      id="description"
                      value={newPayment.description}
                      onChange={(e) =>
                        setNewPayment({
                          ...newPayment,
                          description: e.target.value,
                        })
                      }
                      className="col-span-3"
                      placeholder="Payment description"
                    />
                  </div>
                )}

                {newPayment.direction === "pay_balance" &&
                  newPayment.payment_id && (
                    <div className="grid grid-cols-4 items-center gap-4">
                      <Label htmlFor="description" className="text-right">
                        Payment Description
                      </Label>
                      <Input
                        id="description"
                        value={newPayment.description}
                        onChange={(e) =>
                          setNewPayment({
                            ...newPayment,
                            description: e.target.value,
                          })
                        }
                        className="col-span-3"
                        placeholder="Payment description"
                      />
                    </div>
                  )}
              </div>

              <div className="flex justify-end gap-2">
                {newPayment.direction === "credit" && (
                  <p className="text-xs text-muted-foreground mr-auto">
                    * For credit payments, please select a package
                  </p>
                )}
                {newPayment.direction === "pay_balance" && (
                  <p className="text-xs text-muted-foreground mr-auto">
                    * Select a previous payment to pay balance
                  </p>
                )}
                <Button
                  variant="outline"
                  onClick={() => setIsAddPaymentDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleAddPayment}
                  disabled={
                    addingPayment ||
                    !newPayment.mobile_number ||
                    (newPayment.direction !== "pay_balance" &&
                      !newPayment.amount) ||
                    (newPayment.direction !== "pay_balance" &&
                      !newPayment.payment_modes) ||
                    (newPayment.direction === "credit" &&
                      newPayment.package_id === "custom" &&
                      !newPayment.due_date) ||
                    (newPayment.direction === "credit" &&
                      !newPayment.package_id) ||
                    (newPayment.direction === "pay_balance" &&
                      !newPayment.payment_id)
                  }
                  className="bg-green-600 hover:bg-green-700"
                >
                  {addingPayment ? "Adding..." : "Add Payment"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
          <Button className="bg-emerald-600 hover:bg-emerald-700">
            <Receipt className="mr-2 h-4 w-4" />
            Generate Invoice
          </Button>
        </div>
      </div>

      <Dialog
        open={isViewDetailsDialogOpen}
        onOpenChange={setIsViewDetailsDialogOpen}
      >
        <DialogContent className="sm:max-w-[600px] overflow-y-auto max-h-[80vh]">
          <DialogHeader>
            <DialogTitle>Payment Details</DialogTitle>
            <DialogDescription>
              Complete information about the selected payment transaction.
            </DialogDescription>
          </DialogHeader>

          {selectedPayment && (
            <div className="py-4">
              <div className="grid gap-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">
                    Member Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Member Name
                      </Label>
                      <p className="text-sm font-medium">
                        {selectedPayment.member_name}
                      </p>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Mobile Number
                      </Label>
                      <p className="text-sm font-medium">
                        {selectedPayment.mobile_number}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">
                    Payment Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Amount
                      </Label>
                      <div
                        className="flex items-center"
                        suppressHydrationWarning
                      >
                        <IndianRupee className="mr-1 h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">
                          {mounted
                            ? formatINR(selectedPayment.amount)
                            : formatINR(0)}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Direction
                      </Label>
                      <Badge
                        className={getDirectionColor(selectedPayment.direction)}
                      >
                        {selectedPayment.direction === "credit"
                          ? "Credit"
                          : selectedPayment.direction === "balance"
                          ? "Balance"
                          : "Debit"}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Payment Mode
                      </Label>
                      <Badge
                        className={getPaymentModeColor(
                          selectedPayment.payment_modes || "Cash"
                        )}
                      >
                        {selectedPayment.payment_modes || "Cash"}
                      </Badge>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Status
                      </Label>
                      <Badge className={getStatusColor(selectedPayment.status)}>
                        {selectedPayment.status.charAt(0).toUpperCase() +
                          selectedPayment.status.slice(1)}
                      </Badge>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">
                    Package Information
                  </h3>
                  <div className="space-y-1">
                    <Label className="text-sm font-medium text-muted-foreground">
                      Package
                    </Label>
                    <p className="text-sm font-medium">
                      {selectedPayment.package_name || "Custom Package"}
                    </p>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">
                    Date Information
                  </h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Created On
                      </Label>
                      <div className="flex items-center">
                        <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">
                          {new Date(
                            selectedPayment.created_on
                          ).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Joining Date
                      </Label>
                      <div className="flex items-center">
                        <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">
                          {selectedPayment.joining_date
                            ? new Date(
                                selectedPayment.joining_date
                              ).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-sm font-medium text-muted-foreground">
                        Due Date
                      </Label>
                      <div className="flex items-center">
                        <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">
                          {selectedPayment.due_date
                            ? new Date(
                                selectedPayment.due_date
                              ).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">
                    Additional Information
                  </h3>
                  <div className="space-y-1">
                    <Label className="text-sm font-medium text-muted-foreground">
                      Description
                    </Label>
                    <p className="text-sm font-medium">
                      {selectedPayment.description || "No description provided"}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end">
            <Button
              variant="outline"
              onClick={() => setIsViewDetailsDialogOpen(false)}
            >
              Close
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {statCards.map((stat) => {
          const IconComponent = stat.icon;
          return (
            <Card key={stat.title}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <IconComponent className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" suppressHydrationWarning>
                  {stat.value}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search payments..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="done">Done</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
          </SelectContent>
        </Select>
        <Select value={paymentModeFilter} onValueChange={setPaymentModeFilter}>
          <SelectTrigger className="w-[150px]">
            <CreditCard className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Payment Mode" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Modes</SelectItem>
            <SelectItem value="credit card">Credit Card</SelectItem>
            <SelectItem value="debit card">Debit Card</SelectItem>
            <SelectItem value="bank transfer">Bank Transfer</SelectItem>
            <SelectItem value="upi">UPI</SelectItem>
            <SelectItem value="cash">Cash</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment History</CardTitle>
          <CardDescription>
            Complete payment history with balance tracking and revenue
            calculations
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loadingPayments ? (
            <div className="text-center py-8 text-muted-foreground">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
              <p className="text-lg">Loading payments...</p>
            </div>
          ) : paymentsError ? (
            <div className="text-center py-8 text-red-600">
              <AlertTriangle className="mx-auto h-12 w-12 mb-4" />
              <p className="text-lg">Error loading payments</p>
              <p className="text-sm">{paymentsError}</p>
            </div>
          ) : filteredPayments.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Receipt className="mx-auto h-12 w-12 mb-4 opacity-50" />
              <p className="text-lg">No payments found</p>
              <p className="text-sm">Add your first payment to get started</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-center">Member</TableHead>
                  <TableHead className="text-center">Plan</TableHead>
                  <TableHead className="text-center">Amount</TableHead>
                  <TableHead className="text-center">Direction</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                  <TableHead className="text-center">Payment Mode</TableHead>
                  <TableHead className="text-center">Payment Date</TableHead>
                  <TableHead className="text-center">Due Date</TableHead>
                  <TableHead className="text-center">Description</TableHead>
                  <TableHead className="text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPayments.map((payment) => (
                  <TableRow key={payment.id} className="hover:bg-muted/50">
                    <TableCell className="text-center">
                      <div className="flex flex-col items-center justify-center">
                        <div className="font-medium">{payment.member_name}</div>
                        <div className="text-sm text-muted-foreground">
                          {payment.mobile_number}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <Badge
                          className={
                            payment.package_id && payment.package_name
                              ? "bg-purple-300 text-purple-800 border-purple-800"
                              : "bg-gray-300 text-gray-800 border-gray-800"
                          }
                        >
                          {payment.package_id && payment.package_name
                            ? payment.package_name
                            : "Custom Package"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div
                        className="flex items-center justify-center font-medium"
                        suppressHydrationWarning
                      >
                        {mounted ? formatINR(payment.amount) : formatINR(0)}
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <Badge className={getDirectionColor(payment.direction)}>
                          {payment.direction === "credit"
                            ? "Credit"
                            : payment.direction === "balance"
                            ? "Balance"
                            : "Debit"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <Badge className={getStatusColor(payment.status)}>
                          {payment.status.charAt(0).toUpperCase() +
                            payment.status.slice(1)}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <Badge
                          className={getPaymentModeColor(
                            payment.payment_modes || "Cash"
                          )}
                        >
                          {payment.payment_modes || "Cash"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-center">
                      {payment.created_on ? (
                        <div className="flex items-center justify-center">
                          <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                          {new Date(payment.created_on).toLocaleDateString()}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          N/A
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {payment.due_date ? (
                        <div className="flex items-center justify-center">
                          <Calendar className="mr-1 h-4 w-4 text-muted-foreground" />
                          {new Date(payment.due_date).toLocaleDateString()}
                        </div>
                      ) : (
                        <span className="text-muted-foreground text-sm">
                          N/A
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      {payment.description || (
                        <span className="text-muted-foreground text-sm">
                          N/A
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex justify-center">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-8 w-8 p-0">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem
                              onClick={() => handleViewDetails(payment)}
                            >
                              <Eye className="mr-2 h-4 w-4" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Download className="mr-2 h-4 w-4" />
                              Download Invoice
                            </DropdownMenuItem>
                            {!shouldDisableMarkAsPaid(payment) && (
                              <DropdownMenuItem
                                onClick={() => handleMarkAsPaid(payment)}
                              >
                                <CheckCircle className="mr-2 h-4 w-4" />
                                Mark as Paid
                              </DropdownMenuItem>
                            )}
                            {!shouldDisableCancel(payment) && (
                              <DropdownMenuItem
                                onClick={() => handleCancel(payment)}
                              >
                                <X className="mr-2 h-4 w-4" />
                                Cancel
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}

          {!loadingPayments &&
            !paymentsError &&
            filteredPayments.length > 0 && (
              <div className="flex items-center justify-between mt-4">
                <div className="text-sm text-muted-foreground">
                  <span>
                    Showing {pageIndexStart + 1}-
                    {Math.min(
                      pageIndexStart + pageSize,
                      filteredPayments.length
                    )}{" "}
                    of {filteredPayments.length}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((p: number) => Math.max(1, p - 1))
                    }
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
                      setCurrentPage((p: number) => Math.min(totalPages, p + 1))
                    }
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
        </CardContent>
      </Card>
    </div>
  );
}
