
"use client";

import React, { useEffect, useState, useRef } from "react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Users, AlertTriangle, CheckCircle, Brain, Eye } from "lucide-react";

interface AnalysisResult {
    status: string;
    confusion_level: number;
    face_count: number;
    state: string;
}

interface StudentData {
    student_id: string;
    timestamp: number;
    analysis: AnalysisResult;
}

export default function TeacherDashboard() {
    const [students, setStudents] = useState<Record<string, StudentData>>({});
    const [history, setHistory] = useState<any[]>([]); // For chart
    const ws = useRef<WebSocket | null>(null);

    useEffect(() => {
        const socket = new WebSocket("ws://localhost:8000/ws/teacher");

        socket.onopen = () => console.log("Teacher Connected");

        socket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data.student_id) {
                    setStudents(prev => ({
                        ...prev,
                        [data.student_id]: data
                    }));

                    setHistory(prev => {
                        // Heuristic: Use data from the first active student found for the chart
                        // OR aggregate average? average is better
                        // MVP: just plot the specific update for now
                        const newPoint = {
                            time: new Date(data.timestamp).toLocaleTimeString(),
                            confusion: data.analysis.confusion_level,
                            student: data.student_id
                        };
                        const newHistory = [...prev, newPoint];
                        if (newHistory.length > 50) newHistory.shift();
                        return newHistory;
                    });
                }
            } catch (e) {
                console.error("Error parsing WS message", e);
            }
        };

        ws.current = socket;
        return () => { socket.close(); };
    }, []);

    // Compute overall class state
    const activeStudents = Object.values(students);
    const confusedCount = activeStudents.filter(s => s.analysis.state === "Confused").length;
    const proctorAlerts = activeStudents.filter(s => s.analysis.state.includes("Alert")).length;

    return (
        <div className="min-h-screen bg-slate-50 p-8">
            <div className="max-w-7xl mx-auto">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">Live Classroom</h1>
                        <p className="text-slate-500">Real-time engagement & proctoring telemetry</p>
                    </div>
                    <div className="flex space-x-4">
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center space-x-2">
                            <Users className="text-blue-500" />
                            <span className="font-bold text-slate-700">{activeStudents.length} Active</span>
                        </div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center space-x-2">
                            <Brain className="text-purple-500" />
                            <span className="font-bold text-slate-700">{confusedCount} Confused</span>
                        </div>
                        <div className="bg-white p-3 rounded-lg shadow-sm border border-slate-200 flex items-center space-x-2">
                            <AlertTriangle className="text-red-500" />
                            <span className="font-bold text-slate-700">{proctorAlerts} Alerts</span>
                        </div>
                    </div>
                </header>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Student Cards */}
                    <div className="lg:col-span-2 space-y-4">
                        <h2 className="text-xl font-semibold text-slate-800 mb-4">Student Status</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {activeStudents.length === 0 && (
                                <p className="text-slate-400 italic">No students connected.</p>
                            )}
                            {activeStudents.map((s) => (
                                <div key={s.student_id} className={`p-4 rounded-xl border-l-4 shadow-sm bg-white ${s.analysis.state.includes("Alert") ? "border-red-500" :
                                        s.analysis.state === "Confused" ? "border-yellow-400" : "border-green-500"
                                    }`}>
                                    <div className="flex justify-between items-start mb-2">
                                        <span className="font-bold text-slate-700 uppercase tracking-wide">Student {s.student_id}</span>
                                        <span className={`px-2 py-0.5 rounded text-xs font-bold ${s.analysis.state.includes("Alert") ? "bg-red-100 text-red-600" :
                                                s.analysis.state === "Confused" ? "bg-yellow-100 text-yellow-600" : "bg-green-100 text-green-600"
                                            }`}>
                                            {s.analysis.state}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between mt-4">
                                        <div className="text-sm">
                                            <div className="flex items-center text-slate-500 mb-1">
                                                <Brain className="w-4 h-4 mr-2" />
                                                Confusion: <span className="font-mono ml-1 text-slate-700">{(s.analysis.confusion_level * 100).toFixed(0)}%</span>
                                            </div>
                                            <div className="flex items-center text-slate-500">
                                                <Eye className="w-4 h-4 mr-2" />
                                                Faces: <span className="font-mono ml-1 text-slate-700">{s.analysis.face_count}</span>
                                            </div>
                                        </div>
                                        {/* Mini chart could go here */}
                                        <div className="h-2 w-24 bg-slate-100 rounded-full overflow-hidden">
                                            <div
                                                className={`h-full ${s.analysis.confusion_level > 0.6 ? 'bg-yellow-400' : 'bg-green-400'}`}
                                                style={{ width: `${Math.min(s.analysis.confusion_level * 100, 100)}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Live Chart */}
                    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
                        <h2 className="text-xl font-semibold text-slate-800 mb-6">Engagement History</h2>
                        <div className="h-64 w-full">
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={history}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="time" hide />
                                    <YAxis domain={[0, 1]} />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="confusion"
                                        stroke="#f59e0b"
                                        strokeWidth={2}
                                        dot={false}
                                        isAnimationActive={false}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
