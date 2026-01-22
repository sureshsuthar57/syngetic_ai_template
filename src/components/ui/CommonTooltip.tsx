import React from 'react';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface CommonTooltipProps {
    children: React.ReactNode;
    content: string;
    disabled?: boolean;
}

export const CommonTooltip: React.FC<CommonTooltipProps> = ({
    children,
    content,
    disabled = false
}) => {
    if (disabled) {
        return <>{children}</>;
    }

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    {children}
                </TooltipTrigger>
                <TooltipContent>
                    <p>{content}</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
};
