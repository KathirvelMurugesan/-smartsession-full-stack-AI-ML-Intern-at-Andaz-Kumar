
import Link from "next/link";
import { GraduationCap, MonitorPlay } from "lucide-react";

export default function Home() {
    return (
        <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4">
            <div className="text-center space-y-6 max-w-2xl">
                <h1 className="text-6xl font-extrabold bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 bg-clip-text text-transparent">
                    SmartSession
                </h1>
                <p className="text-slate-400 text-xl">
                    Next-Generation AI Proctoring & Engagement Analysis
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-12">
                    <Link href="/student" className="group relative block p-8 bg-slate-900 rounded-2xl border border-slate-800 hover:border-blue-500 transition-all duration-300 hover:shadow-[0_0_30px_rgba(59,130,246,0.3)]">
                        <div className="flex flex-col items-center space-y-4">
                            <div className="p-4 bg-blue-500/10 rounded-full group-hover:bg-blue-500/20 transition-colors">
                                <MonitorPlay className="w-12 h-12 text-blue-500" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">Student Portal</h2>
                            <p className="text-slate-500 group-hover:text-slate-400">Join session & start monitoring</p>
                        </div>
                    </Link>

                    <Link href="/teacher" className="group relative block p-8 bg-slate-900 rounded-2xl border border-slate-800 hover:border-purple-500 transition-all duration-300 hover:shadow-[0_0_30px_rgba(168,85,247,0.3)]">
                        <div className="flex flex-col items-center space-y-4">
                            <div className="p-4 bg-purple-500/10 rounded-full group-hover:bg-purple-500/20 transition-colors">
                                <GraduationCap className="w-12 h-12 text-purple-500" />
                            </div>
                            <h2 className="text-2xl font-bold text-white">Teacher Dashboard</h2>
                            <p className="text-slate-500 group-hover:text-slate-400">View live telemetry & insights</p>
                        </div>
                    </Link>
                </div>
            </div>

            <footer className="absolute bottom-8 text-slate-600 text-sm">
                Video-based Proctoring & Affective Computing Engine
            </footer>
        </div>
    );
}
