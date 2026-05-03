import { useNavigate } from "react-router";
import { MoveLeft, Home } from "lucide-react";

const NotFound = () => {
    const navigate = useNavigate();

    return (
        <div className="flex flex-col items-center justify-center min-h-screen bg-background text-foreground p-6 text-center">
            <div className="absolute inset-0 overflow-hidden pointer-events-none">
                <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-pulse" />
                <div
                    className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent/10 rounded-full blur-3xl animate-pulse"
                    style={{ animationDelay: "1s" }}
                />
            </div>

            <div className="relative z-10 max-w-lg w-full">
                <h1 className="text-9xl font-black tracking-tighter text-primary/20 select-none -mb-8 md:-mb-12">
                    404
                </h1>

                <div className="bg-card border border-border rounded-3xl p-8 md:p-12 shadow-2xl backdrop-blur-sm">
                    <div className="mb-6">
                        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-primary/10 text-primary mb-6">
                            <span className="text-4xl font-bold">!</span>
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight mb-2">Page Not Found</h2>
                        <p className="text-muted-foreground text-lg leading-relaxed">
                            The page you are looking for might have been removed, had its name
                            changed, or is temporarily unavailable.
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
                        <button
                            onClick={() => navigate(-1)}
                            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-secondary text-secondary-foreground font-medium transition-all hover:bg-secondary/80 active:scale-95 group"
                        >
                            <MoveLeft className="mr-2 h-4 w-4 transition-transform group-hover:-translate-x-1" />
                            Go Back
                        </button>
                        <button
                            onClick={() => navigate("/")}
                            className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-primary text-primary-foreground font-medium transition-all hover:opacity-90 active:scale-95 shadow-lg shadow-primary/20 group"
                        >
                            <Home className="mr-2 h-4 w-4 transition-transform group-hover:scale-110" />
                            Back to Home
                        </button>
                    </div>
                </div>
            </div>

            <footer className="absolute bottom-8 text-muted-foreground text-sm font-medium">
                &copy; {new Date().getFullYear()} SRTEC PMS. All rights reserved.
            </footer>
        </div>
    );
};

export default NotFound;
