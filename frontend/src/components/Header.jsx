import { useContext } from "react";
import { User, Menu } from "lucide-react";
import { Context } from "../utils/Context";

const Header = ({ isSidebarExpanded, setIsSidebarExpanded }) => {
    const { user, agency } = useContext(Context);
    return (
        <header className="h-16 border-b border-border bg-background/80 backdrop-blur-md top-0 z-10 flex items-center justify-between px-6 transition-all duration-300 relative">
            <div className="flex items-center gap-4">
                <button
                    onClick={() => setIsSidebarExpanded(!isSidebarExpanded)}
                    className="p-2 rounded-lg hover:bg-accent transition-colors lg:hidden"
                >
                    <Menu size={20} />
                </button>
            </div>

            <div className="absolute left-1/2 -translate-x-1/2 hidden md:block">
                <h1 className="text-xl font-black tracking-widest bg-clip-text text-transparent bg-linear-to-r from-primary/80 to-indigo-600 uppercase drop-shadow-sm">
                    {agency?.Agency_Name}
                </h1>
            </div>

            <div className="flex items-center gap-4">
                <button className="flex items-center gap-3 p-1.5 rounded-2xl hover:bg-accent transition-all pl-1.5 pr-4 border border-transparent hover:border-border shadow-sm hover:shadow-md">
                    <div className="w-9 h-9 rounded-xl bg-linear-to-tr from-primary to-indigo-600 flex items-center justify-center text-primary-foreground shadow-lg shadow-primary/20">
                        <User size={20} />
                    </div>
                    <div className="hidden md:block text-left">
                        <p className="text-sm font-bold leading-none bg-clip-text text-transparent bg-linear-to-r from-primary to-indigo-600">
                            {user.User_Name}
                        </p>
                        <p className="text-[10px] tracking-wider font-black text-muted-foreground mt-1 leading-none">
                            {user.User_LoginID}
                        </p>
                    </div>
                </button>
            </div>
        </header>
    );
};

export default Header;
