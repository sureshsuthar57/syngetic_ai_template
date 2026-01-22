import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { getCynthetixLogoByTheme, shouldShowFinalytixLogo, getFinalytixLogoByTheme } from '../utils/logoUtils';
import { useTheme } from '../contexts/ThemeContext';
import {
    ArrowLeft,
    User,
    Mail,
    Calendar,
    Shield,
    Camera,
    Edit,
    Save,
    X,
    CheckCircle,
    Clock,
    Globe,
    Phone,
    MapPin,
    Briefcase,
    Award,
    Star
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { toast } from "@/hooks/use-toast";

const Profile = () => {
    const navigate = useNavigate();
    const { theme } = useTheme();
    const { user } = useAuth();
    const [isEditing, setIsEditing] = useState(false);
    const [profileData, setProfileData] = useState({
        name: user?.name || "John Doe",
        email: user?.email || "john.doe@example.com",
        bio: "AI Agent Developer & Automation Specialist",
        location: "San Francisco, CA",
        phone: "+1 (555) 123-4567",
        website: "https://johndoe.dev",
        company: "Tech Innovations Inc.",
        role: "Senior AI Engineer",
        joinDate: "January 2023",
        lastActive: "2 hours ago"
    });

    const handleSave = () => {
        setIsEditing(false);
        toast({
            title: "Profile Updated",
            description: "Your profile has been successfully updated.",
        });
    };

    const handleCancel = () => {
        setIsEditing(false);
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
            {/* Header */}
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => navigate('/dashboard')}
                                className="hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                                <ArrowLeft className="w-4 h-4 mr-2" />
                                Back to Dashboard
                            </Button>
                            <div className="flex items-center space-x-3">
                                {shouldShowFinalytixLogo() ? (
                                    <img
                                        src={getFinalytixLogoByTheme(theme)}
                                        alt="Finalytix powered by Cynthetix"
                                        className="h-14 w-auto"
                                    />
                                ) : (
                                    <img
                                        src={getCynthetixLogoByTheme(theme)}
                                        alt="Syngentix"
                                        className="h-14 w-auto"
                                    />
                                )}
                                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Profile Settings</h1>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            {isEditing ? (
                                <>
                                    <Button variant="outline" size="sm" onClick={handleCancel}>
                                        <X className="w-4 h-4 mr-2" />
                                        Cancel
                                    </Button>
                                    <Button size="sm" onClick={handleSave}>
                                        <Save className="w-4 h-4 mr-2" />
                                        Save Changes
                                    </Button>
                                </>
                            ) : (
                                <Button size="sm" onClick={() => setIsEditing(true)}>
                                    <Edit className="w-4 h-4 mr-2" />
                                    Edit Profile
                                </Button>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Profile Card */}
                    <div className="lg:col-span-1">
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardContent className="p-8 text-center">
                                {/* Profile Avatar */}
                                <div className="relative mb-6">
                                    <Avatar className="w-32 h-32 mx-auto shadow-2xl border-4 border-white dark:border-slate-700">
                                        <AvatarImage src={user?.picture} />
                                        <AvatarFallback className="text-3xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white">
                                            {profileData.name.split(' ').map(n => n[0]).join('')}
                                        </AvatarFallback>
                                    </Avatar>
                                    {isEditing && (
                                        <Button
                                            size="sm"
                                            className="absolute bottom-2 right-2 rounded-full shadow-lg"
                                        >
                                            <Camera className="w-4 h-4" />
                                        </Button>
                                    )}
                                </div>

                                {/* Profile Info */}
                                <div className="space-y-4">
                                    <div>
                                        <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                                            {profileData.name}
                                        </h2>
                                        <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                            <CheckCircle className="w-3 h-3 mr-1" />
                                            Verified
                                        </Badge>
                                    </div>

                                    <div className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
                                        <div className="flex items-center justify-center space-x-2">
                                            <Mail className="w-4 h-4" />
                                            <span>{profileData.email}</span>
                                        </div>
                                        <div className="flex items-center justify-center space-x-2">
                                            <MapPin className="w-4 h-4" />
                                            <span>{profileData.location}</span>
                                        </div>
                                        <div className="flex items-center justify-center space-x-2">
                                            <Clock className="w-4 h-4" />
                                            <span>Last active {profileData.lastActive}</span>
                                        </div>
                                    </div>
                                </div>

                                {/* Stats */}
                                <div className="grid grid-cols-2 gap-4 mt-6 pt-6 border-t border-slate-200 dark:border-slate-700">
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-indigo-600 dark:text-indigo-400">12</div>
                                        <div className="text-sm text-slate-600 dark:text-slate-400">Agents</div>
                                    </div>
                                    <div className="text-center">
                                        <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">45</div>
                                        <div className="text-sm text-slate-600 dark:text-slate-400">Workflows</div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Profile Details */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Personal Information */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <User className="w-5 h-5 text-indigo-600" />
                                    <span>Personal Information</span>
                                </CardTitle>
                                <CardDescription>
                                    Manage your personal details and contact information
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name">Full Name</Label>
                                        {isEditing ? (
                                            <Input
                                                id="name"
                                                value={profileData.name}
                                                onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{profileData.name}</div>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="email">Email Address</Label>
                                        {isEditing ? (
                                            <Input
                                                id="email"
                                                type="email"
                                                value={profileData.email}
                                                onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{profileData.email}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="bio">Bio</Label>
                                    {isEditing ? (
                                        <Textarea
                                            id="bio"
                                            value={profileData.bio}
                                            onChange={(e) => setProfileData({ ...profileData, bio: e.target.value })}
                                            className="bg-white/50 dark:bg-slate-700/50"
                                            rows={3}
                                        />
                                    ) : (
                                        <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{profileData.bio}</div>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        {isEditing ? (
                                            <Input
                                                id="phone"
                                                value={profileData.phone}
                                                onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md flex items-center space-x-2">
                                                <Phone className="w-4 h-4 text-slate-500" />
                                                <span>{profileData.phone}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="location">Location</Label>
                                        {isEditing ? (
                                            <Input
                                                id="location"
                                                value={profileData.location}
                                                onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md flex items-center space-x-2">
                                                <MapPin className="w-4 h-4 text-slate-500" />
                                                <span>{profileData.location}</span>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="website">Website</Label>
                                    {isEditing ? (
                                        <Input
                                            id="website"
                                            value={profileData.website}
                                            onChange={(e) => setProfileData({ ...profileData, website: e.target.value })}
                                            className="bg-white/50 dark:bg-slate-700/50"
                                        />
                                    ) : (
                                        <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md flex items-center space-x-2">
                                            <Globe className="w-4 h-4 text-slate-500" />
                                            <a href={profileData.website} className="text-indigo-600 hover:text-indigo-800 dark:text-indigo-400">
                                                {profileData.website}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Professional Information */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Briefcase className="w-5 h-5 text-purple-600" />
                                    <span>Professional Information</span>
                                </CardTitle>
                                <CardDescription>
                                    Your work and career details
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="company">Company</Label>
                                        {isEditing ? (
                                            <Input
                                                id="company"
                                                value={profileData.company}
                                                onChange={(e) => setProfileData({ ...profileData, company: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{profileData.company}</div>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="role">Role</Label>
                                        {isEditing ? (
                                            <Input
                                                id="role"
                                                value={profileData.role}
                                                onChange={(e) => setProfileData({ ...profileData, role: e.target.value })}
                                                className="bg-white/50 dark:bg-slate-700/50"
                                            />
                                        ) : (
                                            <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md">{profileData.role}</div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="joinDate">Member Since</Label>
                                    <div className="p-3 bg-slate-50 dark:bg-slate-700 rounded-md flex items-center space-x-2">
                                        <Calendar className="w-4 h-4 text-slate-500" />
                                        <span>{profileData.joinDate}</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Security & Privacy */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Shield className="w-5 h-5 text-green-600" />
                                    <span>Security & Privacy</span>
                                </CardTitle>
                                <CardDescription>
                                    Manage your account security and privacy settings
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="flex items-center justify-between p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                                    <div className="flex items-center space-x-3">
                                        <CheckCircle className="w-5 h-5 text-green-600" />
                                        <div>
                                            <div className="font-medium text-green-900 dark:text-green-100">Email Verified</div>
                                            <div className="text-sm text-green-700 dark:text-green-300">Your email address is verified</div>
                                        </div>
                                    </div>
                                    <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                        Verified
                                    </Badge>
                                </div>

                                <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                                    <div className="flex items-center space-x-3">
                                        <Shield className="w-5 h-5 text-blue-600" />
                                        <div>
                                            <div className="font-medium text-blue-900 dark:text-blue-100">Two-Factor Authentication</div>
                                            <div className="text-sm text-blue-700 dark:text-blue-300">Add an extra layer of security</div>
                                        </div>
                                    </div>
                                    <Button variant="outline" size="sm">
                                        Enable
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Profile;
