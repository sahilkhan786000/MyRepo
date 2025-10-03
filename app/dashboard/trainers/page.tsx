"use client";

import { useState, useEffect } from "react";
import { createClientComponentClient } from "@supabase/auth-helpers-nextjs";
import { useRouter } from "next/navigation";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { motion } from "framer-motion";
import {
  UserCheck,
  UserPlus,
  Search,
  MoreHorizontal,
  Edit,
  Eye,
  Trash2,
  Phone,
  Mail,
  Calendar,
  Star,
  Filter,
  Upload,
  FileText,
  X,
  Award,
  StickyNote,
  LogIn,
  LogOut,
  IndianRupee,
} from "lucide-react";
import { useTrainerStore, Trainer } from "@/lib/store";
import PhoneInput, { isValidPhoneNumber } from 'react-phone-number-input'
import 'react-phone-number-input/style.css'

const availableSpecializations = [
  "Strength Training",
  "Cardio",
  "Yoga",
  "Pilates",
  "CrossFit",
  "Boxing",
  "Swimming",
  "Dance",
  "HIIT",
  "Martial Arts",
  "Nutrition",
  "Rehabilitation",
];


const govtIdTypes = ["Aadhar", "Driving Licence", "Passport", "Voter ID"];
const genders = ["Male", "Female", "Other"];
const employmentTypes = ["Full-time", "Part-time", "Freelance"];
const bloodGroups = [
  "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"
];

const supabase = createClientComponentClient();

export interface ViewTrainer {
  id: string;
  member_id: string;
  first_name: string;
  middle_name?: string | null;
  last_name?: string | null;
  email: string;
  phone: string;
  date_of_birth: string;
  gender: string;
  weight?: number | null;
  height_feet?: number | null;
  height_inches?: number | null;
  address?: string | null;
  blood_group?: string | null;
  govt_id_type: string;
  govt_id_num: string;
  govt_id_attachment?: string | null;
  specializations: string[];
  employment_type: string;
  past_experience?: string | null;
  certifications: string[];
  joined_date: string;
  rating: number;
  notes?: string | null;
  check_in_time?: string | null;
  is_on_duty: boolean;
  session_fee?: number | null;
  owner_id: string;
  created_at: string;
}

export default function TrainersPage() {
  const {
    trainers,
    fetchTrainers,
    addTrainer,
    updateTrainer,
    deleteTrainer,
    checkInTrainer,
    checkOutTrainer,
  } = useTrainerStore();
  const router = useRouter();
  const [searchTerm, setSearchTerm] = useState("");
  const [dutyFilter, setDutyFilter] = useState("all");
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [editTrainer, setEditTrainer] = useState<Partial<Trainer> | null>(null);
  const [initialFile, setInitialFile] = useState<string | null>(null);
  const [trainer, setTrainers] = useState<Trainer[]>([]);

  const [newTrainer, setNewTrainer] = useState<Partial<Trainer>>({
    first_name: "",
    middle_name: "",
    last_name: "",
    email: "",
    phone: "",
    date_of_birth: "",
    gender: "",
    weight: undefined,
    height_feet: undefined,
    height_inches: undefined,
    address: "",
    blood_group: "",
    govt_id_type: "",
    govt_id_num: "",
    specializations: [],
    employment_type: "",
    past_experience: "",
    certifications: [],
    notes: "",
    rating: 0,
    check_in_time: undefined,
    is_on_duty: false,
    session_fee: 0,
    joined_date: new Date().toISOString().split("T")[0],
  });
  const [addLoading, setAddLoading] = useState(false);
  const [editLoading, setEditLoading] = useState(false);
  const [viewTrainer, setViewTrainer] = useState<ViewTrainer | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);

  // Pagination state
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize: number = 10;

  useEffect(() => {
    const checkAuthAndFetch = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        toast.error("You must be logged in to access the dashboard");
        router.push("/login");
        return;
      }
      try {
        await fetchTrainers();
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : "Failed to fetch trainers";
        toast.error(errorMessage);
      }
    };
    checkAuthAndFetch();
  }, [fetchTrainers, router]);

  const filteredTrainers = trainers.filter((trainer) => {
    const fullName = `${trainer.first_name}${trainer.middle_name ? ` ${trainer.middle_name}` : ""
      }${trainer.last_name ? ` ${trainer.last_name}` : ""}`;
    const matchesSearch =
      fullName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trainer.specializations.some((spec) =>
        spec.toLowerCase().includes(searchTerm.toLowerCase())
      );
    const matchesDuty =
      dutyFilter === "all" ||
      (dutyFilter === "on_duty" && trainer.is_on_duty) ||
      (dutyFilter === "off_duty" && !trainer.is_on_duty);
    return matchesSearch && matchesDuty;
  });

  // Reset to first page when filters/search change or data updates
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, dutyFilter, trainers.length]);

  const totalPages = Math.max(1, Math.ceil(filteredTrainers.length / pageSize));
  const pageIndexStart = (currentPage - 1) * pageSize;
  const paginatedTrainers = filteredTrainers.slice(pageIndexStart, pageIndexStart + pageSize);

  const getEmploymentColor = (type: string) => {
    switch (type.toLowerCase()) {
      case "full-time":
        return "bg-blue-100 TAILWIND_CSS_CLASS text-blue-800";
      case "part-time":
        return "bg-purple-100 TAILWIND_CSS_CLASS text-purple-800";
      case "freelance":
        return "bg-orange-100 TAILWIND_CSS_CLASS text-orange-800";
      default:
        return "bg-gray-100 TAILWIND_CSS_CLASS text-gray-800";
    }
  };

  const handleSpecializationChange = (
    specialization: string,
    checked: boolean
  ) => {
    const updateKey = isEditDialogOpen ? setEditTrainer : setNewTrainer;
    updateKey((prev: any) => ({
      ...prev,
      specializations: checked
        ? [...(prev?.specializations ?? []), specialization]
        : (prev?.specializations ?? []).filter(
          (spec: any) => spec !== specialization
        ),
    }));
  };

  const handleCertificationAdd = (certification: string) => {
    if (certification) {
      const updateKey = isEditDialogOpen ? setEditTrainer : setNewTrainer;
      updateKey((prev: any) => ({
        ...prev,
        certifications: (prev?.certifications ?? []).includes(certification)
          ? prev?.certifications
          : [...(prev?.certifications ?? []), certification],
      }));
    }
  };

  const handleCertificationRemove = (certification: string) => {
    const updateKey = isEditDialogOpen ? setEditTrainer : setNewTrainer;
    updateKey((prev: any) => ({
      ...prev,
      certifications: (prev?.certifications ?? []).filter(
        (cert: any) => cert !== certification
      ),
    }));
  };

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error(`File ${file.name} is too large. Maximum 10MB allowed.`);
      return;
    }

    setSelectedFile(file);
  };

  const removeFile = () => {
    setSelectedFile(null);
  };

  const handleAddTrainer = async () => {
    setAddLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You must be logged in");

      const trainerData: Partial<Trainer> = {
        ...newTrainer,
        govt_id_attachment: selectedFile ? selectedFile : null,
        owner_id: user.id,
        member_id: `TR${Date.now()}`,
        joined_date: new Date().toISOString().split("T")[0],
        created_at: new Date().toISOString(),
      };

      await addTrainer(trainerData, selectedFile);

      setNewTrainer({
        first_name: "",
        middle_name: "",
        last_name: "",
        email: "",
        phone: "",
        date_of_birth: "",
        gender: "",
        weight: undefined,
        height_feet: undefined,
        height_inches: undefined,
        address: "",
        blood_group: "",
        govt_id_type: "",
        govt_id_num: "",
        specializations: [],
        employment_type: "",
        past_experience: "",
        certifications: [],
        notes: "",
        govt_id_attachment: null,
        rating: 0,
        check_in_time: undefined,
        is_on_duty: false,
        joined_date: new Date().toISOString().split("T")[0],
      });
      setSelectedFile(null);
      setIsAddDialogOpen(false);
      toast.success("Trainer added successfully!");
    } catch (error: unknown) {
      console.error("Add trainer error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to add trainer";
      toast.error(errorMessage);
    } finally {
      setAddLoading(false);
    }
  };

  const handleEditTrainer = async () => {
    if (!editTrainer?.id) return;
    setEditLoading(true);
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error("You must be logged in");

      const trainerData: Partial<Trainer> = {
        ...editTrainer,
        owner_id: user.id,
      };

      await updateTrainer(editTrainer.id, trainerData, selectedFile);

      setEditTrainer(null);
      setSelectedFile(null);
      setIsEditDialogOpen(false);
      await fetchTrainers();
      toast.success("Trainer updated successfully!");
    } catch (error: unknown) {
      console.error("Update trainer error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to update trainer";
      toast.error(errorMessage);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteTrainer = async (id: string) => {
    try {
      await deleteTrainer(id);
      toast.success("Trainer deleted successfully!");
    } catch (error: unknown) {
      console.error("Delete trainer error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to delete trainer";
      toast.error(errorMessage);
    }
  };

  const handleCheckIn = async (id: string) => {
    try {
      await checkInTrainer(id);
      await fetchTrainers();
      toast.success("Trainer checked in successfully!");
    } catch (error: unknown) {
      console.error("Check-in trainer error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to check in trainer";
      toast.error(errorMessage);
    }
  };

  const handleCheckOut = async (id: string) => {
    try {
      await checkOutTrainer(id);
      await fetchTrainers();
      toast.success("Trainer checked out successfully!");
    } catch (error: unknown) {
      console.error("Check-out trainer error:", error);
      const errorMessage =
        error instanceof Error ? error.message : "Failed to check out trainer";
      toast.error(errorMessage);
    }
  };

  const openEditDialog = (trainer: ViewTrainer) => {
    if (trainer.govt_id_attachment) {
      setInitialFile(trainer.govt_id_attachment);
    }
    const edit_t = {
      ...trainer,
      session_fee: trainer.session_fee ?? undefined,
      govt_id_attachment: null,
    }
    setEditTrainer(edit_t);
    setSelectedFile(null);
    setIsEditDialogOpen(true);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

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
          <h2 className="text-3xl font-bold tracking-tight">Trainers</h2>
          <p className="text-muted-foreground">
            Manage your gym trainers with certifications and notes
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
              <Button className="bg-emerald-600 hover:bg-emerald-700">
                <UserPlus className="mr-2 h-4 w-4" />
                Add Trainer
              </Button>
            </motion.div>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add New Trainer</DialogTitle>
              <DialogDescription>
                Add a new trainer with certifications and notes.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={newTrainer.first_name ?? ""}
                    onChange={(e) =>
                      setNewTrainer({
                        ...newTrainer,
                        first_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="middle_name">Middle Name</Label>
                  <Input
                    id="middle_name"
                    value={newTrainer.middle_name ?? ""}
                    onChange={(e) =>
                      setNewTrainer({
                        ...newTrainer,
                        middle_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={newTrainer.last_name ?? ""}
                    onChange={(e) =>
                      setNewTrainer({
                        ...newTrainer,
                        last_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newTrainer.email ?? ""}
                    onChange={(e) =>
                      setNewTrainer({ ...newTrainer, email: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <PhoneInput
                    placeholder="Enter phone number"
                    value={newTrainer.phone ?? ""}
                    onChange={(value) =>
                      setNewTrainer({ ...newTrainer, phone: value || "" })
                    }
                    defaultCountry="IN"
                    international
                    countryCallingCodeEditable={false}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                  />
                  {newTrainer.phone && !isValidPhoneNumber(newTrainer.phone) && (
                    <p className="text-sm text-red-600">Please enter a valid phone number</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth *</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={newTrainer.date_of_birth ?? ""}
                    onChange={(e) =>
                      setNewTrainer({
                        ...newTrainer,
                        date_of_birth: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender *</Label>
                  <Select
                    onValueChange={(value) =>
                      setNewTrainer({ ...newTrainer, gender: value })
                    }
                    value={newTrainer.gender ?? ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {genders.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employment">Employment Type *</Label>
                  <Select
                    onValueChange={(value) =>
                      setNewTrainer({ ...newTrainer, employment_type: value })
                    }
                    value={newTrainer.employment_type ?? ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employment type" />
                    </SelectTrigger>
                    <SelectContent>
                      {employmentTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="session_fee">Session Fee (₹)</Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="session_fee"
                      type="number"
                      min="0"
                      step="10"
                      value={newTrainer.session_fee ?? ""}
                      onChange={(e) =>
                        setNewTrainer({
                          ...newTrainer,
                          session_fee: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Enter session fee"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="govtIdType">Govt ID Type *</Label>
                  <Select
                    onValueChange={(value) =>
                      setNewTrainer({ ...newTrainer, govt_id_type: value })
                    }
                    value={newTrainer.govt_id_type ?? ""}
                  >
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
                  <Label htmlFor="govtIdNum">Govt ID Number *</Label>
                  <Input
                    id="govtIdNum"
                    value={newTrainer.govt_id_num ?? ""}
                    onChange={(e) =>
                      setNewTrainer({
                        ...newTrainer,
                        govt_id_num: e.target.value,
                      })
                    }
                    placeholder="Enter alphanumeric ID"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    min="0"
                    step="0.1"
                    value={newTrainer.weight ?? ""}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setNewTrainer({
                        ...newTrainer,
                        weight: value >= 0 ? value : undefined, // Ensure non-negative
                      });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height">Height (ft/in)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="height_feet"
                      type="number"
                      min="0" // Add this line
                      max="8" // Optional: reasonable maximum
                      placeholder="Feet"
                      value={newTrainer.height_feet ?? ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        setNewTrainer({
                          ...newTrainer,
                          height_feet: value >= 0 ? value : undefined, // Ensure non-negative
                        });
                      }}
                    />
                    <Input
                      id="height_inches"
                      type="number"
                      min="0" // Add this line
                      max="11" // Optional: max 11 inches
                      placeholder="Inches"
                      value={newTrainer.height_inches ?? ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        setNewTrainer({
                          ...newTrainer,
                          height_inches: value >= 0 ? value : undefined, // Ensure non-negative
                        });
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={newTrainer.address ?? ""}
                    onChange={(e) =>
                      setNewTrainer({ ...newTrainer, address: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood Group</Label>
                  <Select
                    onValueChange={(value) =>
                      setNewTrainer({ ...newTrainer, blood_group: value })
                    }
                    value={newTrainer.blood_group ?? ""}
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
              </div>

              {/* Specializations */}
              <div className="space-y-2">
                <Label>Specializations * (Multiselect)</Label>
                <div className="grid grid-cols-3 gap-2 max-h-32 overflow-y-auto border rounded p-2">
                  {availableSpecializations.map((specialization) => (
                    <div
                      key={specialization}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={specialization}
                        checked={
                          newTrainer.specializations?.includes(
                            specialization
                          ) ?? false
                        }
                        onCheckedChange={(checked) =>
                          handleSpecializationChange(
                            specialization,
                            checked as boolean
                          )
                        }
                      />
                      <Label htmlFor={specialization} className="text-sm">
                        {specialization}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Certifications */}
              <div className="space-y-2">
                <Label>Certifications</Label>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {newTrainer.certifications?.map((cert) => (
                      <Badge
                        key={cert}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => handleCertificationRemove(cert)}
                      >
                        <Award className="mr-1 h-3 w-3" />
                        {cert} ×
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add certification (e.g., NASM-CPT)"
                      onKeyPress={(
                        e: React.KeyboardEvent<HTMLInputElement>
                      ) => {
                        if (e.key === "Enter") {
                          handleCertificationAdd(e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        const input = e.currentTarget
                          .previousElementSibling as HTMLInputElement;
                        handleCertificationAdd(input.value);
                        input.value = "";
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Past Experience */}
              <div className="space-y-2">
                <Label htmlFor="past_experience">Past Experience</Label>
                <Textarea
                  id="past_experience"
                  value={newTrainer.past_experience ?? ""}
                  onChange={(e) =>
                    setNewTrainer({
                      ...newTrainer,
                      past_experience: e.target.value,
                    })
                  }
                  placeholder="Describe past experience..."
                  rows={3}
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={newTrainer.notes ?? ""}
                  onChange={(e) =>
                    setNewTrainer({ ...newTrainer, notes: e.target.value })
                  }
                  placeholder="Additional notes about the trainer..."
                  rows={3}
                />
              </div>

              {/* File Attachment */}
              <div className="space-y-2">
                <Label>Government ID Attachment</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload"
                  />
                  <Label htmlFor="file-upload" className="cursor-pointer">
                    <div className="inline-flex items-center justify-center rounded-md border border-input bg-transparent px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 w-full">
                      <Upload className="mr-2 h-4 w-4" />
                      Upload Government ID (Max 10MB)
                    </div>
                  </Label>

                </div>
                <div className="text-xs text-muted-foreground">
                  Accepted formats: PDF, DOC, DOCX, JPG, JPEG, PNG
                </div>
                {selectedFile && (
                  <div className="flex items-center justify-between bg-muted p-2 rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm">{selectedFile.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                    >
                      <X className="h-4 w-4" />
                    </Button>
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
                onClick={handleAddTrainer}
                className="bg-emerald-600 hover:bg-emerald-700"
                disabled={
                  addLoading ||
                  !newTrainer.first_name ||
                  !newTrainer.email ||
                  !newTrainer.phone ||
                  !newTrainer.date_of_birth ||
                  !newTrainer.gender ||
                  !newTrainer.govt_id_type ||
                  !newTrainer.govt_id_num ||
                  !(newTrainer.specializations?.length ?? 0) ||
                  !newTrainer.employment_type
                }
              >
                {addLoading ? "Adding..." : "Add Trainer"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </motion.div>

      {/* Edit Dialog */}
      {editTrainer && (
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Trainer</DialogTitle>
              <DialogDescription>
                Update trainer details and certifications.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={editTrainer.first_name ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        first_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="middle_name">Middle Name</Label>
                  <Input
                    id="middle_name"
                    value={editTrainer.middle_name ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        middle_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="last_name">Last Name</Label>
                  <Input
                    id="last_name"
                    value={editTrainer.last_name ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        last_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={editTrainer.email ?? ""}
                    onChange={(e) =>
                      setEditTrainer({ ...editTrainer, email: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone *</Label>
                  <div className="relative">
                    <PhoneInput
                      placeholder="Enter phone number"
                      value={editTrainer.phone ?? ""}
                      onChange={(value) =>
                        setEditTrainer({ ...editTrainer, phone: value || "" })
                      }
                      defaultCountry="IN"
                      international
                      countryCallingCodeEditable={false}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                    />
                  </div>
                  {editTrainer.phone && !isValidPhoneNumber(editTrainer.phone) && (
                    <p className="text-sm text-red-600">Please enter a valid phone number</p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date_of_birth">Date of Birth *</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={editTrainer.date_of_birth ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        date_of_birth: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="gender">Gender *</Label>
                  <Select
                    onValueChange={(value) =>
                      setEditTrainer({ ...editTrainer, gender: value })
                    }
                    value={editTrainer.gender ?? ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                    <SelectContent>
                      {genders.map((gender) => (
                        <SelectItem key={gender} value={gender}>
                          {gender}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="employment">Employment Type *</Label>
                  <Select
                    onValueChange={(value) =>
                      setEditTrainer({ ...editTrainer, employment_type: value })
                    }
                    value={editTrainer.employment_type ?? ""}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select employment type" />
                    </SelectTrigger>
                    <SelectContent>
                      {employmentTypes.map((type) => (
                        <SelectItem key={type} value={type}>
                          {type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="session_fee_edit">Session Fee (₹)</Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="session_fee_edit"
                      type="number"
                      min="0"
                      step="10"
                      value={editTrainer.session_fee ?? ""}
                      onChange={(e) =>
                        setEditTrainer({
                          ...editTrainer,
                          session_fee: e.target.value
                            ? parseFloat(e.target.value)
                            : undefined,
                        })
                      }
                      placeholder="Enter session fee"
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="govtIdType">Govt ID Type *</Label>
                  <Select
                    onValueChange={(value) =>
                      setEditTrainer({ ...editTrainer, govt_id_type: value })
                    }
                    value={editTrainer.govt_id_type ?? ""}
                  >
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
                  <Label htmlFor="govtIdNum">Govt ID Number *</Label>
                  <Input
                    id="govtIdNum"
                    value={editTrainer.govt_id_num ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        govt_id_num: e.target.value,
                      })
                    }
                    placeholder="Enter alphanumeric ID"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="weight">Weight (kg)</Label>
                  <Input
                    id="weight"
                    type="number"
                    min="0" // Add this line
                    step="0.1" // Optional: allow decimals
                    value={editTrainer.weight ?? ""}
                    onChange={(e) => {
                      const value = parseFloat(e.target.value);
                      setEditTrainer({
                        ...editTrainer,
                        weight: value >= 0 ? value : undefined, // Ensure non-negative
                      });
                    }}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="height">Height (ft/in)</Label>
                  <div className="flex gap-2">
                    <Input
                      id="height_feet"
                      type="number"
                      min="0" // Add this line
                      max="8" // Optional: reasonable maximum
                      placeholder="Feet"
                      value={editTrainer.height_feet ?? ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        setEditTrainer({
                          ...editTrainer,
                          height_feet: value >= 0 ? value : undefined, // Ensure non-negative
                        });
                      }}
                    />
                    <Input
                      id="height_inches"
                      type="number"
                      min="0" // Add this line
                      max="11" // Optional: max 11 inches
                      placeholder="Inches"
                      value={editTrainer.height_inches ?? ""}
                      onChange={(e) => {
                        const value = parseInt(e.target.value);
                        setEditTrainer({
                          ...editTrainer,
                          height_inches: value >= 0 ? value : undefined, // Ensure non-negative
                        });
                      }}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={editTrainer.address ?? ""}
                    onChange={(e) =>
                      setEditTrainer({
                        ...editTrainer,
                        address: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="blood_group">Blood Group</Label>
                  <Select
                    onValueChange={(value) =>
                      setEditTrainer({ ...editTrainer, blood_group: value })
                    }
                    value={editTrainer.blood_group ?? ""}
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
              </div>

              {/* Specializations */}
              <div className="space-y-2">
                <Label>Specializations * (Multiselect)</Label>
                <div className="grid grid-cols-3 gap-2 max-h-32 overflow-y-auto border rounded p-2">
                  {availableSpecializations.map((specialization) => (
                    <div
                      key={specialization}
                      className="flex items-center space-x-2"
                    >
                      <Checkbox
                        id={specialization}
                        checked={
                          editTrainer.specializations?.includes(
                            specialization
                          ) ?? false
                        }
                        onCheckedChange={(checked) =>
                          handleSpecializationChange(
                            specialization,
                            checked as boolean
                          )
                        }
                      />
                      <Label htmlFor={specialization} className="text-sm">
                        {specialization}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>

              {/* Certifications */}
              <div className="space-y-2">
                <Label>Certifications</Label>
                <div className="space-y-2">
                  <div className="flex flex-wrap gap-2">
                    {editTrainer.certifications?.map((cert) => (
                      <Badge
                        key={cert}
                        variant="secondary"
                        className="cursor-pointer"
                        onClick={() => handleCertificationRemove(cert)}
                      >
                        <Award className="mr-1 h-3 w-3" />
                        {cert} ×
                      </Badge>
                    ))}
                  </div>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Add certification (e.g., NASM-CPT)"
                      onKeyPress={(
                        e: React.KeyboardEvent<HTMLInputElement>
                      ) => {
                        if (e.key === "Enter") {
                          handleCertificationAdd(e.currentTarget.value);
                          e.currentTarget.value = "";
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={(e) => {
                        const input = e.currentTarget
                          .previousElementSibling as HTMLInputElement;
                        handleCertificationAdd(input.value);
                        input.value = "";
                      }}
                    >
                      Add
                    </Button>
                  </div>
                </div>
              </div>

              {/* Past Experience */}
              <div className="space-y-2">
                <Label htmlFor="past_experience">Past Experience</Label>
                <Textarea
                  id="past_experience"
                  value={editTrainer.past_experience ?? ""}
                  onChange={(e) =>
                    setEditTrainer({
                      ...editTrainer,
                      past_experience: e.target.value,
                    })
                  }
                  placeholder="Describe past experience..."
                  rows={3}
                />
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  value={editTrainer.notes ?? ""}
                  onChange={(e) =>
                    setEditTrainer({ ...editTrainer, notes: e.target.value })
                  }
                  placeholder="Additional notes about the trainer..."
                  rows={3}
                />
              </div>

              {/* File Attachment */}
              <div className="space-y-2">
                <Label>Government ID Attachment</Label>
                <div className="flex items-center gap-2">
                  <Input
                    type="file"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    onChange={handleFileUpload}
                    className="hidden"
                    id="file-upload-edit"
                  />
                  <Label htmlFor="file-upload-edit" className="cursor-pointer">
                    <div className="inline-flex items-center justify-center rounded-md border border-input bg-transparent px-4 py-2 text-sm font-medium ring-offset-background transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 w-full">
                      <Upload className="mr-2 h-4 w-4" />
                      Update Government ID (Max 10MB)
                    </div>
                  </Label>
                </div>
                <div className="text-xs text-muted-foreground">
                  Accepted formats: PDF, DOC, DOCX, JPG, JPEG, PNG
                </div>
                {initialFile ? (
                  <div className="text-sm text-muted-foreground flex gap-2">
                    <p>Current document: </p>
                    <a href={initialFile} target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline flex items-center justify-center"><FileText className="h-3 w-3 text-muted-foreground" />link</a>
                  </div>
                ) : (
                  <div className="text-sm text-muted-foreground">
                    No document uploaded
                  </div>
                )}
                {selectedFile && (
                  <div className="flex items-center justify-between bg-muted p-2 rounded">
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4" />
                      <span className="text-sm">{selectedFile.name}</span>
                      <span className="text-xs text-muted-foreground">
                        ({(selectedFile.size / (1024 * 1024)).toFixed(1)} MB)
                      </span>
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={removeFile}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                )}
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
                  editLoading ||
                  !editTrainer.first_name ||
                  !editTrainer.email ||
                  !editTrainer.phone ||
                  !editTrainer.date_of_birth ||
                  !editTrainer.gender ||
                  !editTrainer.govt_id_type ||
                  !editTrainer.govt_id_num ||
                  !(editTrainer.specializations?.length ?? 0) ||
                  !editTrainer.employment_type
                }
              >
                {editLoading ? "Updating..." : "Update Trainer"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}

      {/* View Details Dialog */}
      {viewTrainer && (
        <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
          <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Trainer Details</DialogTitle>
              <DialogDescription>
                View complete trainer information and details.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-6 py-4">
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Personal Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Full Name</Label>
                    <p className="text-sm font-medium">
                      {viewTrainer.first_name} {viewTrainer.middle_name} {viewTrainer.last_name}
                    </p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Email</Label>
                    <p className="text-sm font-medium">{viewTrainer.email}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Phone</Label>
                    <p className="text-sm font-medium">{viewTrainer.phone}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Date of Birth</Label>
                    <p className="text-sm font-medium">{viewTrainer.date_of_birth}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Gender</Label>
                    <p className="text-sm font-medium">{viewTrainer.gender}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Blood Group</Label>
                    <p className="text-sm font-medium">{viewTrainer.blood_group || 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Address</Label>
                    <p className="text-sm font-medium">{viewTrainer.address || 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Weight</Label>
                    <p className="text-sm font-medium">{viewTrainer.weight ? `${viewTrainer.weight} kg` : 'Not specified'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Height</Label>
                    <p className="text-sm font-medium">
                      {viewTrainer.height_feet ? `${viewTrainer.height_feet}'${viewTrainer.height_inches || 0}"` : 'Not specified'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Employment Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Employment Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">Employment Type</Label>
                    <Badge className={getEmploymentColor(viewTrainer.employment_type)}>
                      {viewTrainer.employment_type}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Member ID</Label>
                    <p className="text-sm font-medium">{viewTrainer.member_id}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Joined Date</Label>
                    <p className="text-sm font-medium">{new Date(viewTrainer.joined_date).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Rating</Label>
                    <div className="flex items-center">
                      <Star className="mr-1 h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm font-medium">{viewTrainer.rating}</span>
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Duty Status</Label>
                    <Badge variant={viewTrainer.is_on_duty ? "default" : "secondary"}>
                      {viewTrainer.is_on_duty ? "On Duty" : "Off Duty"}
                    </Badge>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Session Fee</Label>
                    <p className="text-sm font-medium">
                      {viewTrainer.session_fee ? `₹${viewTrainer.session_fee}` : `₹0`}
                    </p>
                  </div>
                </div>
              </div>

              {/* Government ID Information */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Government ID Information</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label className="text-muted-foreground">ID Type</Label>
                    <p className="text-sm font-medium">{viewTrainer.govt_id_type}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">ID Number</Label>
                    <p className="text-sm font-medium">{viewTrainer.govt_id_num}</p>
                  </div>
                  <div className="col-span-2">
                    <Label className="text-muted-foreground">ID Attachment</Label>
                    {viewTrainer.govt_id_attachment ? (
                      <div className="flex items-center gap-2 mt-1">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <a className="text-sm font-medium" href={viewTrainer.govt_id_attachment}
                          target="_blank"
                          rel="noopener noreferrer">Link to attachment</a>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground mt-1">No ID attachment uploaded</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Specializations & Certifications */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Professional Qualifications</h3>
                <div className="space-y-4">
                  <div>
                    <Label className="text-muted-foreground">Specializations</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {viewTrainer.specializations.map((spec) => (
                        <Badge key={spec} variant="outline">
                          {spec}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Certifications</Label>
                    <div className="flex flex-wrap gap-2 mt-2">
                      {viewTrainer.certifications?.map((cert) => (
                        <Badge key={cert} variant="secondary">
                          <Award className="mr-1 h-3 w-3" />
                          {cert}
                        </Badge>
                      )) || <p className="text-sm text-muted-foreground">No certifications</p>}
                    </div>
                  </div>
                </div>
              </div>

              {/* Experience & Notes */}
              <div className="space-y-4">
                <h3 className="font-semibold text-lg">Additional Information</h3>
                <div className="space-y-4">
                  <div>
                    <Label className="text-muted-foreground">Past Experience</Label>
                    <p className="text-sm mt-2">{viewTrainer.past_experience || 'No past experience recorded'}</p>
                  </div>
                  <div>
                    <Label className="text-muted-foreground">Notes</Label>
                    <p className="text-sm mt-2">{viewTrainer.notes || 'No notes available'}</p>
                  </div>
                </div>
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

      {/* Stats Cards */}
      <motion.div
        className="grid gap-4 md:grid-cols-3"
        variants={containerVariants}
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
            title: "On Duty",
            value: trainers.filter((t) => t.is_on_duty).length,
            icon: UserCheck,
            color: "text-purple-600",
          },
          {
            title: "Average Rating",
            value: (
              trainers.reduce((sum, t) => sum + t.rating, 0) /
              trainers.length || 0
            ).toFixed(1),
            icon: Star,
            color: "text-yellow-600",
          },
        ].map((stat, index) => (
          <motion.div key={stat.title} variants={itemVariants}>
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
            placeholder="Search trainers..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8"
          />
        </div>
        <Select value={dutyFilter} onValueChange={setDutyFilter}>
          <SelectTrigger className="w-[180px]">
            <Filter className="mr-2 h-4 w-4" />
            <SelectValue placeholder="Filter by duty status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Duty Status</SelectItem>
            <SelectItem value="on_duty">On Duty</SelectItem>
            <SelectItem value="off_duty">Off Duty</SelectItem>
          </SelectContent>
        </Select>
      </motion.div>

      {/* Trainers Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.4 }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Trainers List</CardTitle>
            <CardDescription>
              Complete trainer information with certifications and notes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Table className="table-fixed w-full">
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[20%]">Trainer</TableHead>
                  <TableHead className="w-[15%]">Contact</TableHead>
                  <TableHead className="w-[15%]">Specializations</TableHead>
                  <TableHead className="w-[12%]">Certifications</TableHead>
                  <TableHead className="w-[10%]">Notes</TableHead>
                  <TableHead className="w-[10%]">Employment</TableHead>
                  <TableHead className="w-[8%]">Session Fee</TableHead>
                  <TableHead className="w-[8%]">Rating</TableHead>
                  <TableHead className="w-[8%]">Duty Status</TableHead>
                  <TableHead className="text-right w-[8%]">Actions</TableHead>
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
                      <div className="flex items-center space-x-3">
                        <Avatar>
                          <AvatarFallback className="bg-gray-200 text-gray-800 font-bold">
                            {`${trainer.first_name}${trainer.middle_name
                              ? ` ${trainer.middle_name}`
                              : ""
                              }${trainer.last_name ? ` ${trainer.last_name}` : ""
                              }`
                              .charAt(0)
                              .toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="font-medium">
                            {trainer.first_name}
                            {trainer.middle_name
                              ? ` ${trainer.middle_name}`
                              : ""}{" "}
                            {trainer.last_name ?? ""}
                          </div>
                          <div className="text-sm text-muted-foreground flex items-center">
                            <Calendar className="mr-1 h-3 w-3" />
                            Joined{" "}
                            {new Date(trainer.joined_date).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <div className="flex items-center text-sm max-w-[150px] truncate">
                          <Mail className="mr-1 h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{trainer.email}</span>
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground max-w-[150px] truncate">
                          <Phone className="mr-1 h-3 w-3 flex-shrink-0" />
                          <span className="truncate">{trainer.phone}</span>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1 max-w-[150px]">
                        {(() => {
                          const specs = trainer.specializations;
                          return (
                            <>
                              {specs.slice(0, 2).map((spec: string) => (
                                <Badge
                                  key={spec}
                                  variant="outline"
                                  className="text-xs truncate max-w-[60px]"
                                >
                                  <span className="truncate">{spec}</span>
                                </Badge>
                              ))}
                              {specs.length > 2 && (
                                <Badge variant="outline" className="text-xs">
                                  +{specs.length - 2}
                                </Badge>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1 max-w-[120px]">
                        {(() => {
                          const certs = trainer.certifications;
                          return certs.length > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {certs.slice(0, 2).map((cert: string) => (
                                <Badge
                                  key={cert}
                                  variant="secondary"
                                  className="text-xs truncate max-w-[50px]"
                                >
                                  <Award className="mr-1 h-3 w-3 flex-shrink-0" />
                                  <span className="truncate">{cert}</span>
                                </Badge>
                              ))}
                              {certs.length > 2 && (
                                <Badge variant="secondary" className="text-xs">
                                  +{certs.length - 2}
                                </Badge>
                              )}
                            </div>
                          ) : (
                            <span className="text-muted-foreground text-sm">
                              None
                            </span>
                          );
                        })()}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="max-w-[100px]">
                        {trainer.notes ? (
                          <div className="flex items-center gap-1">
                            <StickyNote className="h-3 w-3 flex-shrink-0" />
                            <span className="text-sm truncate">
                              {trainer.notes}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            No notes
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={getEmploymentColor(trainer.employment_type)}
                      >
                        {trainer.employment_type}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div>
                        ₹{trainer.session_fee}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <Star className="mr-1 h-4 w-4 fill-yellow-400 text-yellow-400" />
                        <span className="font-medium">{trainer.rating}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge
                        className={trainer.is_on_duty ? "bg-green-200 text-green-800" : "bg-gray-200 text-gray-800"}
                      >
                        {trainer.is_on_duty ? "On Duty" : "Off Duty"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem
                            onClick={() => {
                              const govt_idAttachment = (typeof trainer.govt_id_attachment === "string") ? trainer.govt_id_attachment : null;
                              const trains = {
                                ...trainer,
                                govt_id_attachment: govt_idAttachment,
                              }
                              setViewTrainer(trains);
                              setIsViewDialogOpen(true);
                            }}
                          >
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            onClick={() => {
                              const govt_idAttachment = (typeof trainer.govt_id_attachment === "string") ? trainer.govt_id_attachment : null;
                              const trains = {
                                ...trainer,
                                govt_id_attachment: govt_idAttachment,
                              }
                              openEditDialog(trains)
                            }}
                          >
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </DropdownMenuItem>
                          {!trainer.is_on_duty ? (
                            <DropdownMenuItem
                              onClick={() => handleCheckIn(trainer.id)}
                            >
                              <LogIn className="mr-2 h-4 w-4" />
                              Check In
                            </DropdownMenuItem>
                          ) : (
                            <DropdownMenuItem
                              onClick={() => handleCheckOut(trainer.id)}
                            >
                              <LogOut className="mr-2 h-4 w-4" />
                              Check Out
                            </DropdownMenuItem>
                          )}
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
            {/* Pagination Controls */}
            <div className="flex items-center justify-between mt-4">
              <div className="text-sm text-muted-foreground">
                {filteredTrainers.length === 0 ? (
                  <span>No trainers</span>
                ) : (
                  <span>
                    Showing {pageIndexStart + 1}-{Math.min(pageIndexStart + pageSize, filteredTrainers.length)} of {filteredTrainers.length}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p: number) => Math.max(1, p - 1))}
                >
                  Prev
                </Button>
                <span className="text-sm">
                  Page {currentPage} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p: number) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </motion.div>
  );
}
