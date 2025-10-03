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
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import {
  Bell,
  Shield,
  Palette,
  Save,
  Building,
  Clock,
  MapPin,
  Star,
  Users,
  Dumbbell,
} from "lucide-react";
import { motion } from "framer-motion";
import { toast } from "sonner";

interface GymSettings {
  id?: string;
  gym_name: string;
  email: string;
  phone: string;
  address: string;
  description: string;
  timezone: string;
  currency: string;
  operating_hours: {
    open_time: string;
    close_time: string;
    alert_before_close: number;
  };
  location: {
    latitude: string;
    longitude: string;
    city: string;
    state: string;
    zip_code: string;
    country: string;
  };
  owner_info: {
    name: string;
    email: string;
    phone: string;
    license: string;
  };
  gym_capacity: number;
  gym_size: string;
  rating: number;
  sections: string[];
  facilities: string[];
}

export default function SettingsPage() {
  const [gymSettings, setGymSettings] = useState<GymSettings>({
    gym_name: "",
    email: "",
    phone: "",
    address: "",
    description: "",
    timezone: "India",
    currency: "INR",
    operating_hours: {
      open_time: "06:00:00",
      close_time: "22:00:00",
      alert_before_close: 30,
    },
    location: {
      latitude: "",
      longitude: "",
      city: "",
      state: "",
      zip_code: "",
      country: "United States",
    },
    owner_info: {
      name: "",
      email: "",
      phone: "",
      license: "",
    },
    gym_capacity: 50,
    gym_size: "0 sq ft",
    rating: 0,
    sections: [],
    facilities: [],
  });

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const response = await fetch("/api/gym-settings");
        if (response.ok) {
          const { data } = await response.json();
          if (data) {
            setGymSettings({
              id: data.id,
              gym_name: data.gym_name || "",
              email: data.email || "",
              phone: data.phone || "",
              address: data.address || "",
              description: data.description || "",
              timezone: data.timezone || "India",
              currency: data.currency || "INR",
              operating_hours: {
                open_time: data.open_time || "06:00:00",
                close_time: data.close_time || "22:00:00",
                alert_before_close: data.alert_before_close ?? 30,
              },
              location: {
                latitude: data.latitude || "",
                longitude: data.longitude || "",
                city: data.city || "",
                state: data.state || "",
                zip_code: data.zip_code || "",
                country: data.country || "United States",
              },
              owner_info: {
                name: data.owner_name || "",
                email: data.owner_email || "",
                phone: data.owner_phone || "",
                license: data.business_license || "",
              },
              gym_capacity: data.gym_capacity ?? 50,
              gym_size: data.gym_size || "0 sq ft",
              rating: data.rating ?? 0,
              sections: Array.isArray(data.sections) ? data.sections : [],
              facilities: Array.isArray(data.facilities) ? data.facilities : [],
            });
          } else {
            // If no data, keep the initial state
            setGymSettings((prev) => ({
              ...prev,
              sections: prev.sections || [],
              facilities: prev.facilities || [],
            }));
          }
        } else {
          toast.error("Failed to fetch gym settings");
        }
      } catch (error) {
        toast.error("Error fetching gym settings");
        console.error("Fetch error:", error);
      }
    };
    fetchSettings();
  }, []);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
  };

  const handleSaveSettings = async () => {
    try {
      // Validate numeric fields
      if (
        gymSettings.location.latitude &&
        isNaN(Number(gymSettings.location.latitude))
      ) {
        toast.error("Invalid latitude value");
        return;
      }
      if (
        gymSettings.location.longitude &&
        isNaN(Number(gymSettings.location.longitude))
      ) {
        toast.error("Invalid longitude value");
        return;
      }
      if (isNaN(Number(gymSettings.rating))) {
        toast.error("Invalid rating value");
        return;
      }
      if (isNaN(Number(gymSettings.gym_capacity))) {
        toast.error("Invalid gym capacity value");
        return;
      }
      if (isNaN(Number(gymSettings.operating_hours.alert_before_close))) {
        toast.error("Invalid alert before close value");
        return;
      }

      const response = await fetch("/api/gym-settings", {
        method: gymSettings.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: gymSettings.id,
          gym_name: gymSettings.gym_name,
          email: gymSettings.email,
          phone: gymSettings.phone,
          address: gymSettings.address,
          description: gymSettings.description,
          timezone: gymSettings.timezone,
          currency: gymSettings.currency,
          open_time: gymSettings.operating_hours.open_time,
          close_time: gymSettings.operating_hours.close_time,
          alert_before_close: Number(
            gymSettings.operating_hours.alert_before_close
          ),
          latitude: gymSettings.location.latitude
            ? Number(gymSettings.location.latitude)
            : null,
          longitude: gymSettings.location.longitude
            ? Number(gymSettings.location.longitude)
            : null,
          city: gymSettings.location.city,
          state: gymSettings.location.state,
          zip_code: gymSettings.location.zip_code,
          country: gymSettings.location.country,
          owner_name: gymSettings.owner_info.name,
          owner_email: gymSettings.owner_info.email,
          owner_phone: gymSettings.owner_info.phone,
          business_license: gymSettings.owner_info.license,
          gym_capacity: Number(gymSettings.gym_capacity),
          gym_size: gymSettings.gym_size,
          rating: Number(gymSettings.rating),
          sections: gymSettings.sections,
          facilities: gymSettings.facilities,
        }),
      });
      if (response.ok) {
        const { data } = await response.json();
        if (data) {
          setGymSettings({
            id: data.id,
            gym_name: data.gym_name || "",
            email: data.email || "",
            phone: data.phone || "",
            address: data.address || "",
            description: data.description || "",
            timezone: data.timezone || "India",
            currency: data.currency || "INR",
            operating_hours: {
              open_time: data.open_time || "06:00:00",
              close_time: data.close_time || "22:00:00",
              alert_before_close: data.alert_before_close ?? 30,
            },
            location: {
              latitude: data.latitude || "",
              longitude: data.longitude || "",
              city: data.city || "",
              state: data.state || "",
              zip_code: data.zip_code || "",
              country: data.country || "United States",
            },
            owner_info: {
              name: data.owner_name || "",
              email: data.owner_email || "",
              phone: data.owner_phone || "",
              license: data.business_license || "",
            },
            gym_capacity: data.gym_capacity ?? 50,
            rating: data.rating ?? 0,
            gym_size: data.gym_size || "0 sq ft",
            sections: Array.isArray(data.sections) ? data.sections : [],
            facilities: Array.isArray(data.facilities) ? data.facilities : [],
          });
        }
        toast.success("Settings saved successfully! ⚙️");
      } else {
        const { error } = await response.json();
        toast.error(error || "Failed to save settings");
      }
    } catch (error) {
      toast.error("Error saving settings");
      console.error("Save error:", error);
    }
  };

  const handleAddSection = (newSection: string) => {
    if (newSection && !gymSettings.sections.includes(newSection)) {
      setGymSettings({
        ...gymSettings,
        sections: [...gymSettings.sections, newSection],
      });
    }
  };

  const handleRemoveSection = (sectionToRemove: string) => {
    setGymSettings({
      ...gymSettings,
      sections: gymSettings.sections.filter(
        (section) => section !== sectionToRemove
      ),
    });
  };

  const handleAddFacility = (newFacility: string) => {
    if (newFacility && !gymSettings.facilities.includes(newFacility)) {
      setGymSettings({
        ...gymSettings,
        facilities: [...gymSettings.facilities, newFacility],
      });
    }
  };

  const handleRemoveFacility = (facilityToRemove: string) => {
    setGymSettings({
      ...gymSettings,
      facilities: gymSettings.facilities.filter(
        (facility) => facility !== facilityToRemove
      ),
    });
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
          <h2 className="text-3xl font-bold tracking-tight">Gym Settings</h2>
          <p className="text-muted-foreground">
            Manage your gym information, operations, and preferences
          </p>
        </div>
        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
          <Button
            onClick={handleSaveSettings}
            className="bg-emerald-600 hover:bg-emerald-700"
          >
            <Save className="mr-2 h-4 w-4" />
            Save Changes
          </Button>
        </motion.div>
      </motion.div>

      <motion.div
        className="space-y-6"
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building className="h-5 w-5" />
                Gym Information
              </CardTitle>
              <CardDescription>
                Update your gym's basic information and contact details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="gymName">Gym Name</Label>
                  <Input
                    id="gymName"
                    value={gymSettings.gym_name}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        gym_name: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={gymSettings.email}
                    onChange={(e) =>
                      setGymSettings({ ...gymSettings, email: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    value={gymSettings.phone}
                    onChange={(e) =>
                      setGymSettings({ ...gymSettings, phone: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Select
                    value={gymSettings.timezone}
                    onValueChange={(value) =>
                      setGymSettings({ ...gymSettings, timezone: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="India">India Standard Time</SelectItem>
                      <SelectItem value="America/New_York">
                        Eastern Time
                      </SelectItem>
                      <SelectItem value="America/Chicago">
                        Central Time
                      </SelectItem>
                      <SelectItem value="America/Denver">
                        Mountain Time
                      </SelectItem>
                      <SelectItem value="America/Los_Angeles">
                        Pacific Time
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={gymSettings.address}
                  onChange={(e) =>
                    setGymSettings({ ...gymSettings, address: e.target.value })
                  }
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={gymSettings.description}
                  onChange={(e) =>
                    setGymSettings({
                      ...gymSettings,
                      description: e.target.value,
                    })
                  }
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Operating Hours & Location
              </CardTitle>
              <CardDescription>
                Set operating hours with close alerts and location details.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="openTime">Opening Time</Label>
                  <Input
                    id="openTime"
                    type="time"
                    value={gymSettings.operating_hours.open_time}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        operating_hours: {
                          ...gymSettings.operating_hours,
                          open_time: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="closeTime">Closing Time</Label>
                  <Input
                    id="closeTime"
                    type="time"
                    value={gymSettings.operating_hours.close_time}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        operating_hours: {
                          ...gymSettings.operating_hours,
                          close_time: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="alertTime">Alert Before Close (min)</Label>
                  <Input
                    id="alertTime"
                    type="number"
                    value={gymSettings.operating_hours.alert_before_close}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        operating_hours: {
                          ...gymSettings.operating_hours,
                          alert_before_close: Number.parseInt(e.target.value),
                        },
                      })
                    }
                  />
                </div>
              </div>
              <Separator />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={gymSettings.location.city}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          city: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={gymSettings.location.state}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          state: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="zipCode">Zip Code</Label>
                  <Input
                    id="zipCode"
                    value={gymSettings.location.zip_code}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          zip_code: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="country">Country</Label>
                  <Input
                    id="country"
                    value={gymSettings.location.country}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          country: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="latitude">Latitude</Label>
                  <Input
                    id="latitude"
                    value={gymSettings.location.latitude}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          latitude: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="longitude">Longitude</Label>
                  <Input
                    id="longitude"
                    value={gymSettings.location.longitude}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        location: {
                          ...gymSettings.location,
                          longitude: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Owner Information
              </CardTitle>
              <CardDescription>
                Gym owner details and licensing information.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="ownerName">Owner Name</Label>
                  <Input
                    id="ownerName"
                    value={gymSettings.owner_info.name}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        owner_info: {
                          ...gymSettings.owner_info,
                          name: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerEmail">Owner Email</Label>
                  <Input
                    id="ownerEmail"
                    type="email"
                    value={gymSettings.owner_info.email}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        owner_info: {
                          ...gymSettings.owner_info,
                          email: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="ownerPhone">Owner Phone</Label>
                  <Input
                    id="ownerPhone"
                    value={gymSettings.owner_info.phone}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        owner_info: {
                          ...gymSettings.owner_info,
                          phone: e.target.value,
                        },
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="license">Business License</Label>
                  <Input
                    id="license"
                    value={gymSettings.owner_info.license}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        owner_info: {
                          ...gymSettings.owner_info,
                          license: e.target.value,
                        },
                      })
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Dumbbell className="h-5 w-5" />
                Gym Capacity & Size
              </CardTitle>
              <CardDescription>
                Physical specifications and capacity limits.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="capacity">Gym Capacity (people)</Label>
                  <Input
                    id="capacity"
                    type="number"
                    value={gymSettings.gym_capacity}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        gym_capacity: Number.parseInt(e.target.value),
                      })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="size">Gym Size</Label>
                  <Input
                    id="size"
                    value={gymSettings.gym_size}
                    onChange={(e) =>
                      setGymSettings({
                        ...gymSettings,
                        gym_size: e.target.value,
                      })
                    }
                    placeholder="e.g., 5000 sq ft"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="rating">Gym Rating</Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="rating"
                      type="number"
                      step="0.1"
                      min="0"
                      max="5"
                      value={gymSettings.rating}
                      onChange={(e) =>
                        setGymSettings({
                          ...gymSettings,
                          rating: Number.parseFloat(e.target.value),
                        })
                      }
                    />
                    <div className="flex items-center">
                      <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                      <span className="text-sm text-muted-foreground ml-1">
                        / 5
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={itemVariants}>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MapPin className="h-5 w-5" />
                Sections & Facilities
              </CardTitle>
              <CardDescription>
                Manage gym sections and available facilities.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-base font-medium">Gym Sections</Label>
                <p className="text-sm text-muted-foreground mb-3">
                  Different areas and sections available in your gym.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {gymSettings.sections.map((section) => (
                    <Badge
                      key={section}
                      variant="secondary"
                      className="cursor-pointer"
                      onClick={() => handleRemoveSection(section)}
                    >
                      {section} ×
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add new section (e.g., Yoga Studio)"
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddSection(e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={(e) => {
                      const input = e.currentTarget
                        .previousElementSibling as HTMLInputElement;
                      handleAddSection(input.value);
                      input.value = "";
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
              <Separator />
              <div>
                <Label className="text-base font-medium">Facilities</Label>
                <p className="text-sm text-muted-foreground mb-3">
                  Additional facilities and amenities available to members.
                </p>
                <div className="flex flex-wrap gap-2 mb-3">
                  {gymSettings.facilities.map((facility) => (
                    <Badge
                      key={facility}
                      variant="outline"
                      className="cursor-pointer"
                      onClick={() => handleRemoveFacility(facility)}
                    >
                      {facility} ×
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Add new facility (e.g., Juice Bar)"
                    onKeyPress={(e) => {
                      if (e.key === "Enter") {
                        handleAddFacility(e.currentTarget.value);
                        e.currentTarget.value = "";
                      }
                    }}
                  />
                  <Button
                    variant="outline"
                    onClick={(e) => {
                      const input = e.currentTarget
                        .previousElementSibling as HTMLInputElement;
                      handleAddFacility(input.value);
                      input.value = "";
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </motion.div>
    </motion.div>
  );
}
