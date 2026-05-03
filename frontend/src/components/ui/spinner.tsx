import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface SpinnerProps {
  className?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
}

const Spinner = ({ className, size = "md" }: SpinnerProps) => {
  const sizeClasses: Record<string, string> = {
    xs: "size-3",
    sm: "size-4",
    md: "size-6",
    lg: "size-8",
    xl: "size-12",
  };

  return (
    <Loader2 
      className={cn(
        "animate-spin text-primary/60", 
        sizeClasses[size] || sizeClasses.md,
        className
      )} 
    />
  );
};

export { Spinner };
