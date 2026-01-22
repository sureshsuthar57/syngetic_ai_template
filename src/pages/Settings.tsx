import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { getCynthetixLogoByTheme, shouldShowFinalytixLogo, getFinalytixLogoByTheme } from '../utils/logoUtils';
import { useTheme } from '../contexts/ThemeContext';
import { API_CONFIG } from '@/config/env';
import {
    ArrowLeft,
    Settings as SettingsIcon,
    Bell,
    Shield,
    Palette,
    Globe,
    Database,
    Zap,
    Lock,
    Eye,
    EyeOff,
    Save,
    RefreshCw,
    Trash2,
    Download,
    Upload,
    Key,
    Smartphone,
    Monitor,
    Moon,
    Sun,
    Volume2,
    VolumeX
} from "lucide-react";
import { toast } from "@/hooks/use-toast";

const Settings = () => {
    const navigate = useNavigate();
    const { theme, setTheme } = useTheme();
    const [settings, setSettings] = useState({
        notifications: {
            email: true,
            push: true,
            sms: false,
            marketing: false
        },
        privacy: {
            profileVisibility: "public",
            showEmail: false,
            showPhone: false,
            dataSharing: false
        },
        appearance: {
            theme: theme,
            fontSize: "medium",
            compactMode: false,
            animations: true
        },
        security: {
            twoFactor: false,
            sessionTimeout: "30",
            loginAlerts: true,
            deviceTracking: true
        },
        api: {
            rateLimit: "1000",
            timeout: (API_CONFIG.TIMEOUT / 1000).toString(),
            retries: "3",
            caching: true
        }
    });

    const handleSave = () => {
        toast({
            title: "Settings Saved",
            description: "Your settings have been successfully updated.",
        });
    };

    const handleReset = () => {
        toast({
            title: "Settings Reset",
            description: "All settings have been reset to default values.",
        });
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-purple-50 to-pink-100 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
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
                                <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Settings</h1>
                            </div>
                        </div>
                        <div className="flex items-center space-x-2">
                            <Button variant="outline" size="sm" onClick={handleReset}>
                                <RefreshCw className="w-4 h-4 mr-2" />
                                Reset
                            </Button>
                            <Button size="sm" onClick={handleSave}>
                                <Save className="w-4 h-4 mr-2" />
                                Save Changes
                            </Button>
                        </div>
                    </div>
                </div>
            </div>

            <div className="container mx-auto px-4 py-8">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Settings Navigation */}
                    <div className="lg:col-span-1">
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader>
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <SettingsIcon className="w-5 h-5 text-indigo-600" />
                                    <span>Settings</span>
                                </CardTitle>
                                <CardDescription>
                                    Customize your experience
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button variant="ghost" className="w-full justify-start">
                                    <Bell className="w-4 h-4 mr-3" />
                                    Notifications
                                </Button>
                                <Button variant="ghost" className="w-full justify-start">
                                    <Palette className="w-4 h-4 mr-3" />
                                    Appearance
                                </Button>
                                <Button variant="ghost" className="w-full justify-start">
                                    <Shield className="w-4 h-4 mr-3" />
                                    Privacy & Security
                                </Button>
                                <Button variant="ghost" className="w-full justify-start">
                                    <Database className="w-4 h-4 mr-3" />
                                    API Settings
                                </Button>
                                <Button variant="ghost" className="w-full justify-start">
                                    <Globe className="w-4 h-4 mr-3" />
                                    General
                                </Button>
                            </CardContent>
                        </Card>
                    </div>

                    {/* Settings Content */}
                    <div className="lg:col-span-2 space-y-6">
                        {/* Notifications */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Bell className="w-5 h-5 text-blue-600" />
                                    <span>Notifications</span>
                                </CardTitle>
                                <CardDescription>
                                    Choose how you want to be notified about updates and activities
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Email Notifications</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Receive notifications via email
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.notifications.email}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    notifications: { ...settings.notifications, email: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Push Notifications</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Receive push notifications in your browser
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.notifications.push}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    notifications: { ...settings.notifications, push: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">SMS Notifications</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Receive notifications via SMS
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.notifications.sms}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    notifications: { ...settings.notifications, sms: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Marketing Emails</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Receive promotional and marketing emails
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.notifications.marketing}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    notifications: { ...settings.notifications, marketing: checked }
                                                })
                                            }
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Appearance */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Palette className="w-5 h-5 text-purple-600" />
                                    <span>Appearance</span>
                                </CardTitle>
                                <CardDescription>
                                    Customize the look and feel of your interface
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Theme</Label>
                                        <Select
                                            value={settings.appearance.theme}
                                            onValueChange={(value) =>
                                                setSettings({
                                                    ...settings,
                                                    appearance: { ...settings.appearance, theme: value }
                                                })
                                            }
                                        >
                                            <SelectTrigger className="bg-white/50 dark:bg-slate-700/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="light">
                                                    <div className="flex items-center space-x-2">
                                                        <Sun className="w-4 h-4" />
                                                        <span>Light</span>
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="dark">
                                                    <div className="flex items-center space-x-2">
                                                        <Moon className="w-4 h-4" />
                                                        <span>Dark</span>
                                                    </div>
                                                </SelectItem>
                                                <SelectItem value="system">
                                                    <div className="flex items-center space-x-2">
                                                        <Monitor className="w-4 h-4" />
                                                        <span>System</span>
                                                    </div>
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="space-y-2">
                                        <Label>Font Size</Label>
                                        <Select
                                            value={settings.appearance.fontSize}
                                            onValueChange={(value) =>
                                                setSettings({
                                                    ...settings,
                                                    appearance: { ...settings.appearance, fontSize: value }
                                                })
                                            }
                                        >
                                            <SelectTrigger className="bg-white/50 dark:bg-slate-700/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="small">Small</SelectItem>
                                                <SelectItem value="medium">Medium</SelectItem>
                                                <SelectItem value="large">Large</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Compact Mode</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Use a more compact interface layout
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.appearance.compactMode}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    appearance: { ...settings.appearance, compactMode: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Animations</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Enable smooth animations and transitions
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.appearance.animations}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    appearance: { ...settings.appearance, animations: checked }
                                                })
                                            }
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Privacy & Security */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Shield className="w-5 h-5 text-green-600" />
                                    <span>Privacy & Security</span>
                                </CardTitle>
                                <CardDescription>
                                    Manage your privacy settings and security preferences
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="space-y-4">
                                    <div className="space-y-2">
                                        <Label>Profile Visibility</Label>
                                        <Select
                                            value={settings.privacy.profileVisibility}
                                            onValueChange={(value) =>
                                                setSettings({
                                                    ...settings,
                                                    privacy: { ...settings.privacy, profileVisibility: value }
                                                })
                                            }
                                        >
                                            <SelectTrigger className="bg-white/50 dark:bg-slate-700/50">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="public">Public</SelectItem>
                                                <SelectItem value="private">Private</SelectItem>
                                                <SelectItem value="friends">Friends Only</SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Two-Factor Authentication</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Add an extra layer of security to your account
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.security.twoFactor}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    security: { ...settings.security, twoFactor: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Login Alerts</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Get notified when someone logs into your account
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.security.loginAlerts}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    security: { ...settings.security, loginAlerts: checked }
                                                })
                                            }
                                        />
                                    </div>

                                    <div className="flex items-center justify-between">
                                        <div className="space-y-1">
                                            <Label className="text-base font-medium">Device Tracking</Label>
                                            <p className="text-sm text-slate-600 dark:text-slate-400">
                                                Track and manage your logged-in devices
                                            </p>
                                        </div>
                                        <Switch
                                            checked={settings.security.deviceTracking}
                                            onCheckedChange={(checked) =>
                                                setSettings({
                                                    ...settings,
                                                    security: { ...settings.security, deviceTracking: checked }
                                                })
                                            }
                                        />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* API Settings */}
                        <Card className="shadow-xl border-0 bg-white/70 dark:bg-slate-800/70 backdrop-blur-sm">
                            <CardHeader className="pb-4">
                                <CardTitle className="flex items-center space-x-2 text-slate-900 dark:text-slate-100">
                                    <Database className="w-5 h-5 text-orange-600" />
                                    <span>API Settings</span>
                                </CardTitle>
                                <CardDescription>
                                    Configure your API preferences and limits
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-6">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="rateLimit">Rate Limit (requests/hour)</Label>
                                        <Input
                                            id="rateLimit"
                                            value={settings.api.rateLimit}
                                            onChange={(e) =>
                                                setSettings({
                                                    ...settings,
                                                    api: { ...settings.api, rateLimit: e.target.value }
                                                })
                                            }
                                            className="bg-white/50 dark:bg-slate-700/50"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="timeout">Timeout (seconds)</Label>
                                        <Input
                                            id="timeout"
                                            value={settings.api.timeout}
                                            onChange={(e) =>
                                                setSettings({
                                                    ...settings,
                                                    api: { ...settings.api, timeout: e.target.value }
                                                })
                                            }
                                            className="bg-white/50 dark:bg-slate-700/50"
                                        />
                                    </div>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div className="space-y-1">
                                        <Label className="text-base font-medium">Enable Caching</Label>
                                        <p className="text-sm text-slate-600 dark:text-slate-400">
                                            Cache API responses for better performance
                                        </p>
                                    </div>
                                    <Switch
                                        checked={settings.api.caching}
                                        onCheckedChange={(checked) =>
                                            setSettings({
                                                ...settings,
                                                api: { ...settings.api, caching: checked }
                                            })
                                        }
                                    />
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Settings;
