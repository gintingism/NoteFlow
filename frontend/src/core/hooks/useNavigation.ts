"use client";

import { useSidebar } from "@shell/NavigationRail/SidebarProvider";
import { useRouter } from "next/navigation"




export const useNavigation = (meetingId: string, meetingTitle: string) => {
    const router = useRouter();
    const { setCurrentMeeting } = useSidebar();

    const handleNavigation = () => {
        setCurrentMeeting({ id: meetingId, title: meetingTitle });
        router.push(`/meeting-details?id=${meetingId}`);
    };

    return handleNavigation;
};

