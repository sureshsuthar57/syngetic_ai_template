import {useEffect, useState} from "react";
import {Button} from "@/components/ui/button";
import {Card, CardContent} from "@/components/ui/card";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";
import {Badge} from "@/components/ui/badge";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger
} from "@/components/ui/dialog";

import {MultiSelect, MultiSelectOption} from "@/components/ui/multi-select";
import {AlertTriangle, Calendar, Mail, Plus, UserCheck, UserMinus, UserPlus, Users, UserX} from "lucide-react";
import {useToast} from "@/hooks/use-toast.ts";
import {useAuth} from "@/hooks/useAuth.ts";
import {ApiUser, CombinedUser, useUserService} from "@/services/userService";

interface UserManagerProps {
    agentId: string;
}

// Using types from userService

// Fallback mock data for users (used when API fails)
const mockUsers: CombinedUser[] = [
    {
        id: "1",
        name: "Sarah Johnson",
        email: "sarah.johnson@company.com",
        role: "admin",
        status: "active",
        avatar: "/placeholder.svg",
        joinDate: "2024-01-15",
        lastActive: "2 hours ago",
        isApiUser: false
    },
    {
        id: "2",
        name: "Mike Chen",
        email: "mike.chen@company.com",
        role: "member",
        status: "active",
        avatar: "/placeholder.svg",
        joinDate: "2024-01-10",
        lastActive: "1 day ago",
        isApiUser: false
    },
    {
        id: "3",
        name: "Emily Davis",
        email: "emily.davis@company.com",
        role: "member",
        status: "pending",
        avatar: "/placeholder.svg",
        joinDate: "2024-01-20",
        lastActive: "Never",
        isApiUser: false
    }
];

const UserManager = ({agentId}: UserManagerProps) => {
    const [users, setUsers] = useState<CombinedUser[]>([]);
    const [teamUsers, setTeamUsers] = useState<CombinedUser[]>([]);
    const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false);
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const {user, token, isAuthenticated, isLoading: authLoading} = useAuth();
    const {toast} = useToast();
    const [inviteForm, setInviteForm] = useState({
        selectedUserIds: [] as string[]
    });
    const [userToDelete, setUserToDelete] = useState<CombinedUser | null>(null);
    const userService = useUserService();

    // Function to convert API user to combined user structure
    const convertApiUserToCombinedUser = (apiUser: ApiUser): CombinedUser => {
        return {
            id: apiUser.id,
            name: apiUser.display_name,
            email: apiUser.email,
            role: apiUser.id == user.id ? 'admin' : 'member', // Default role as requested
            status: 'active', // Default status
            avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(apiUser.display_name)}&background=0D8ABC&color=fff`,
            joinDate: new Date(apiUser._ts * 1000).toISOString().split('T')[0], // Convert timestamp to date
            lastActive: 'Recently',
            isApiUser: true,
            originalApiUser: apiUser
        };
    };

    const getAgentUsers = async () => {
        try {
            setLoading(true);
            const data = await userService.getAgentUsers(agentId);

            console.log('Agent Users:', data);

            // Convert API users to combined structure
            const apiUsers = data.map(convertApiUserToCombinedUser);

            setUsers(apiUsers);

        } catch (error) {
            console.error('Error fetching agent users:', error);
            toast({
                title: "Error",
                description: "Failed to load Agent Users",
                variant: "destructive"
            });
            // Fallback to mock users if API fails
            setUsers(mockUsers);
        } finally {
            setLoading(false);
        }
    }

    const getTeamUsers = async () => {
        try {
            setLoading(true);
            const data = await userService.getAllUsers();

            console.log('Team Users:', data);

            // Convert API users to combined structure
            const apiUsers = data.map(convertApiUserToCombinedUser);

            setTeamUsers(apiUsers);

        } catch (error) {
            console.error('Error fetching team users:', error);
            toast({
                title: "Error",
                description: "Failed to load Team Users",
                variant: "destructive"
            });
            // Fallback to mock users if API fails
            setTeamUsers(mockUsers);
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        getAgentUsers();
        getTeamUsers();
    }, [agentId]);


    const handleInviteUser = async () => {
        if (inviteForm.selectedUserIds.length === 0) return;

        try {
            setLoading(true);

            const result = await userService.inviteUsersToAgent(inviteForm.selectedUserIds, agentId);

            if (result.failed.length === 0) {
                await getAgentUsers();
                toast({
                    title: "Success",
                    description: "New users added successfully"
                });
                setInviteForm({selectedUserIds: []});
                setIsInviteDialogOpen(false);
            } else {
                toast({
                    title: "Some invitations failed",
                    description: `${result.failed.length} users could not be added. Please try again.`,
                    variant: "destructive"
                });
            }
        } catch (error) {
            console.error('Error inviting users:', error);
            toast({
                title: "Error",
                description: "Failed to send invitations",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };


    const toggleUserStatus = (userId: string) => {
        setUsers(users.map(user =>
            user.id === userId
                ? {...user, status: user.status === 'active' ? 'inactive' : 'active' as const}
                : user
        ));
    };

    const removeUser = async (userId: string) => {
        try {
            setLoading(true);
            const userToRemove = users.find(user => user.id === userId);

            await userService.removeUserFromAgent(userToRemove.email, agentId);

            await getAgentUsers();
            toast({
                title: "Success",
                description: "Selected User Removed from the Agent successfully"
            });
            setIsDeleteDialogOpen(false);
            setUserToDelete(null);

        } catch (error) {
            console.error('Error removing user:', error);
            toast({
                title: "Error",
                description: "Failed to remove User from the Agent",
                variant: "destructive"
            });
        } finally {
            setLoading(false);
        }
    };

    const confirmDeleteUser = (user: CombinedUser) => {
        setUserToDelete(user);
        setIsDeleteDialogOpen(true);
    };


    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h2 className="text-2xl font-bold">Team Members</h2>
                    <p className="text-muted-foreground">Manage who has access to this agent</p>
                </div>
                <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                    <DialogTrigger asChild>
                        <Button className="bg-gradient-primary hover:opacity-90">
                            <Plus className="w-4 h-4 mr-2"/>
                            Invite User
                        </Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Invite Team Member</DialogTitle>
                            <DialogDescription>
                                Add a new team member to this agent
                            </DialogDescription>
                        </DialogHeader>
                        <div className="space-y-4">
                            <div>
                                <label className="text-sm font-medium">Select Users</label>
                                {(() => {
                                    // Filter out users who already have access to this agent
                                    const availableUsers = teamUsers.filter(teamUser =>
                                        !users.some(agentUser => agentUser.email === teamUser.email)
                                    );

                                    if (availableUsers.length === 0) {
                                        return <p className="text-sm text-muted-foreground p-2">All team users already
                                            have access to this agent</p>;
                                    }

                                    // Convert to MultiSelectOption format
                                    const options: MultiSelectOption[] = availableUsers.map(user => ({
                                        value: user.email,
                                        label: user.name,
                                        email: user.email,
                                        avatar: user.avatar
                                    }));

                                    return (
                                        <MultiSelect
                                            options={options}
                                            value={inviteForm.selectedUserIds}
                                            onChange={(selectedIds) => setInviteForm({
                                                ...inviteForm,
                                                selectedUserIds: selectedIds
                                            })}
                                            placeholder="Select users to invite..."
                                        />
                                    );
                                })()}
                            </div>

                            <div className="flex justify-end space-x-2">
                                <Button variant="outline" onClick={() => setIsInviteDialogOpen(false)}>
                                    Cancel
                                </Button>
                                <Button onClick={handleInviteUser} disabled={inviteForm.selectedUserIds.length === 0}>
                                    Send Invitation
                                </Button>
                            </div>
                        </div>
                    </DialogContent>
                </Dialog>
            </div>

            {loading ? (
                <div className="grid gap-4">
                    {[...Array(4)].map((_, index) => (
                        <Card key={index} className="shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <div className="w-12 h-12 bg-muted rounded-full animate-pulse"></div>
                                        <div>
                                            <div className="h-5 bg-muted rounded w-32 animate-pulse mb-2"></div>
                                            <div className="flex items-center space-x-2 mb-1">
                                                <div className="w-4 h-4 bg-muted rounded animate-pulse"></div>
                                                <div className="h-4 bg-muted rounded w-48 animate-pulse"></div>
                                            </div>
                                            <div className="flex items-center space-x-2">
                                                <div className="w-4 h-4 bg-muted rounded animate-pulse"></div>
                                                <div className="h-4 bg-muted rounded w-32 animate-pulse"></div>
                                                <div className="w-1 h-1 bg-muted rounded-full animate-pulse"></div>
                                                <div className="h-4 bg-muted rounded w-28 animate-pulse"></div>
                                            </div>
                                        </div>
                                    </div>
                                    <div className="flex items-center space-x-3">
                                        <div className="flex items-center space-x-2">
                                            <div className="h-6 bg-muted rounded-full w-16 animate-pulse"></div>
                                            <div className="h-6 bg-muted rounded-full w-20 animate-pulse"></div>
                                        </div>
                                        <div className="flex items-center space-x-1">
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled
                                                className="w-8 h-8 bg-muted border-muted animate-pulse"
                                            >
                                                <div
                                                    className="w-4 h-4 bg-muted-foreground/50 rounded animate-pulse"></div>
                                            </Button>
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                disabled
                                                className="w-8 h-8 bg-muted border-muted animate-pulse"
                                            >
                                                <div
                                                    className="w-4 h-4 bg-muted-foreground/50 rounded animate-pulse"></div>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : users.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-4 animate-fade-in">
                    <div className="relative mb-8">
                        {/* AI Avatar */}
                        <div
                            className="w-24 h-24 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
                            <svg className="w-12 h-12 text-white" fill="currentColor" viewBox="0 0 24 24">
                                <path
                                    d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z"/>
                            </svg>
                        </div>

                        {/* User Avatar */}
                        <div
                            className="w-20 h-20 bg-gradient-to-br from-green-500 to-teal-600 rounded-full flex items-center justify-center absolute -bottom-2 -right-2 animate-pulse">
                            <Users className="w-10 h-10 text-white"/>
                        </div>
                    </div>

                    <div className="text-center max-w-md">
                        <h3 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mb-4 animate-slide-up">
                            No Team Members Yet
                        </h3>
                        <p className="text-gray-600 dark:text-gray-400 mb-8 leading-relaxed animate-slide-up-delay">
                            Your agent is ready to collaborate! Add team members to start working together and share the
                            power of AI assistance.
                        </p>

                        <div className="flex flex-col sm:flex-row gap-4 justify-center animate-slide-up-delay-2">
                            <Button
                                onClick={() => setIsInviteDialogOpen(true)}
                                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white px-8 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105 shadow-lg hover:shadow-xl"
                            >
                                <UserPlus className="w-5 h-5 mr-2"/>
                                Invite Your First User
                            </Button>

                            {/* <Button
                                variant="outline"
                                className="border-2 border-gray-300 dark:border-gray-600 hover:border-blue-500 dark:hover:border-blue-400 px-8 py-3 rounded-lg font-medium transition-all duration-300 transform hover:scale-105"
                            >
                                <Users className="w-5 h-5 mr-2" />
                                Learn More
                            </Button> */}
                        </div>
                    </div>

                    {/* Decorative elements */}
                    <div
                        className="absolute top-10 left-10 w-2 h-2 bg-blue-400 rounded-full animate-ping opacity-75"></div>
                    <div className="absolute top-20 right-20 w-3 h-3 bg-purple-400 rounded-full animate-ping opacity-75"
                         style={{animationDelay: '0.5s'}}></div>
                    <div
                        className="absolute bottom-20 left-20 w-2 h-2 bg-green-400 rounded-full animate-ping opacity-75"
                        style={{animationDelay: '1s'}}></div>
                    <div
                        className="absolute bottom-10 right-10 w-3 h-3 bg-teal-400 rounded-full animate-ping opacity-75"
                        style={{animationDelay: '1.5s'}}></div>
                </div>
            ) : (
                <div className="grid gap-4">
                    {users.map((user) => (
                        <Card key={user.id} className="shadow-card">
                            <CardContent className="p-6">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center space-x-4">
                                        <Avatar className="w-12 h-12">
                                            <AvatarImage src={user.avatar}/>
                                            <AvatarFallback className="bg-secondary">
                                                {user.name.split(' ').map(n => n[0]).join('')}
                                            </AvatarFallback>
                                        </Avatar>
                                        <div>
                                            <h3 className="font-medium">{user.name}</h3>
                                            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                                <Mail className="w-4 h-4"/>
                                                <span>{user.email}</span>
                                            </div>
                                            <div
                                                className="flex items-center space-x-2 text-sm text-muted-foreground mt-1">
                                                <Calendar className="w-4 h-4"/>
                                                <span>Joined {user.joinDate}</span>
                                                <span>•</span>
                                                <span>Last active {user.lastActive}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center space-x-3">
                                        <div className="flex items-center space-x-2">
                                            <Badge variant={user.role === 'admin' ? 'default' : 'secondary'}>
                                                {user.role}
                                            </Badge>
                                            <Badge
                                                variant={user.status === 'active' ? 'default' : user.status === 'pending' ? 'secondary' : 'destructive'}>
                                                {user.status}
                                            </Badge>
                                            {/*{user.isApiUser && (
                                                 <Badge variant="outline" className="text-xs">
                                                     API User
                                                 </Badge>
                                             )}*/}
                                        </div>

                                        <div className="flex items-center space-x-1">

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => toggleUserStatus(user.id)}
                                            >
                                                {user.status === 'active' ? (
                                                    <UserX className="w-4 h-4"/>
                                                ) : (
                                                    <UserCheck className="w-4 h-4"/>
                                                )}
                                            </Button>

                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => confirmDeleteUser(user)}
                                                className="hover:bg-destructive hover:text-destructive-foreground"
                                            >
                                                <UserMinus className="w-4 h-4"/>
                                            </Button>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Delete User Confirmation Dialog */}
            <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
                <DialogContent className="max-w-md">
                    <div className="flex flex-col items-center text-center space-y-6 py-6">
                        {/* Animated Warning Icon */}
                        <div className="relative">
                            <div
                                className="w-20 h-20 bg-red-100 dark:bg-red-900/20 rounded-full flex items-center justify-center animate-pulse">
                                <AlertTriangle className="w-10 h-10 text-red-600 dark:text-red-400"/>
                            </div>
                            {/* Pulsing ring effect */}
                            <div
                                className="absolute inset-0 w-20 h-20 border-2 border-red-300 dark:border-red-700 rounded-full animate-ping opacity-75"></div>
                        </div>

                        {/* User Avatar with Delete Animation */}
                        <div className="relative">
                            <Avatar className="w-16 h-16">
                                <AvatarImage src={userToDelete?.avatar}/>
                                <AvatarFallback className="bg-secondary">
                                    {userToDelete?.name.split(' ').map(n => n[0]).join('')}
                                </AvatarFallback>
                            </Avatar>
                            {/* Animated delete line */}
                            <div className="absolute inset-0 flex items-center justify-center">
                                <div className="w-full h-0.5 bg-red-500 transform rotate-45 animate-pulse"></div>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <DialogTitle className="text-xl font-semibold text-gray-900 dark:text-gray-100">
                                Remove User
                            </DialogTitle>
                            <DialogDescription className="text-gray-600 dark:text-gray-400">
                                Are you sure you want to remove <span
                                className="font-semibold text-gray-900 dark:text-gray-100">"{userToDelete?.name}"</span> from
                                this agent?
                            </DialogDescription>
                            <p className="text-sm text-gray-500 dark:text-gray-500">
                                This user will lose access to this agent and all associated conversations.
                            </p>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex space-x-3 w-full">
                            <Button
                                variant="outline"
                                onClick={() => {
                                    setIsDeleteDialogOpen(false);
                                    setUserToDelete(null);
                                }}
                                className="flex-1"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={() => userToDelete && removeUser(userToDelete.id)}
                                disabled={loading}
                                className="flex-1 bg-red-600 hover:bg-red-700 text-white"
                            >
                                {loading ? (
                                    <div className="flex items-center space-x-2">
                                        <div
                                            className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                                        <span>Removing...</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center space-x-2">
                                        <UserMinus className="w-4 h-4"/>
                                        <span>Remove</span>
                                    </div>
                                )}
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
};

export default UserManager;