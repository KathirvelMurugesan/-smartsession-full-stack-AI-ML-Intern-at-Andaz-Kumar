
"use client";

import React, { useEffect, useRef, useState, useCallback } from "react";
import Webcam from "react-webcam";
import { Camera, AlertCircle, CheckCircle, Wifi, WifiOff } from "lucide-react";

const VIDEO_CONSTRAINTS = {
    width: 640,
    height: 480,
    facingMode: "user",
};

export default function StudentPortal() {
    const webcamRef = useRef<Webcam>(null);
    const ws = useRef<WebSocket | null>(null);
    const [isConnected, setIsConnected] = useState(false);
    const [status, setStatus] = useState("Initializing...");

    const connectWebSocket = useCallback(() => {
        // Connect to backend WS
        const socket = new WebSocket("ws://localhost:8000/ws/student");

        socket.onopen = () => {
            setIsConnected(true);
            setStatus("Connected and Monitoring");
            console.log("WebSocket Connected");
        };

        socket.onclose = () => {
            setIsConnected(false);
            setStatus("Disconnected - Reconnecting...");
            console.log("WebSocket Disconnected");
            // Reconnect after 3s
            setTimeout(connectWebSocket, 3000);
        };

        socket.onerror = (err) => {
            console.error("WebSocket Error:", err);
            // socket.close(); // Don't close on error immediately, let onclose handle it
        };

        ws.current = socket;
    }, []);

    useEffect(() => {
        connectWebSocket();
        return () => {
            ws.current?.close();
        };
    }, [connectWebSocket]);

    // Capture and send frame
    useEffect(() => {
        const interval = setInterval(() => {
            if (webcamRef.current && ws.current && ws.current.readyState === WebSocket.OPEN) {
                const imageSrc = webcamRef.current.getScreenshot();
                if (imageSrc) {
                    ws.current.send(JSON.stringify({
                        image: imageSrc,
                        timestamp: Date.now()
                    }));
                }
            }
        }, 200); // 5 FPS

        return () => clearInterval(interval);
    }, []);

    return (
        <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-4">
            <div className="w-full max-w-4xl bg-slate-800 rounded-2xl shadow-2xl overflow-hidden border border-slate-700">

                {/* Header */}
                <div className="bg-slate-900 p-6 flex justify-between items-center border-b border-slate-700">
                    <div className="flex items-center space-x-3">
                        <Camera className="w-8 h-8 text-blue-500" />
                        <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent">
                            SmartSession
                        </h1>
                    </div>
                    <div className={`flex items-center space-x-2 px-3 py-1 rounded-full text-sm font-medium ${isConnected ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                        {isConnected ? <Wifi className="w-4 h-4" /> : <WifiOff className="w-4 h-4" />}
                        <span>{isConnected ? "Live" : "Offline"}</span>
                    </div>
                </div>

                {/* Main Content */}
                <div className="p-8 flex flex-col items-center">
                    <div className="relative rounded-xl overflow-hidden shadow-lg border-2 border-slate-600">
                        <Webcam
                            audio={false}
                            ref={webcamRef}
                            screenshotFormat="image/jpeg"
                            videoConstraints={VIDEO_CONSTRAINTS}
                            className="w-[640px] h-[480px] object-cover"
                        />

                        {/* Overlay Status */}
                        <div className="absolute bottom-4 left-4 right-4 bg-black/60 backdrop-blur-md p-3 rounded-lg flex items-center justify-center space-x-2">
                            <div className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></div>
                            <span className="text-sm font-medium">Monitoring Active</span>
                        </div>
                    </div>

                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl">
                        <div className="bg-slate-700/50 p-4 rounded-xl flex items-center space-x-3">
                            <CheckCircle className="w-6 h-6 text-green-400" />
                            <div>
                                <h3 className="font-semibold text-slate-200">System Check</h3>
                                <p className="text-xs text-slate-400">Camera & Network Operational</p>
                            </div>
                        </div>
                        <div className="bg-slate-700/50 p-4 rounded-xl flex items-center space-x-3">
                            <AlertCircle className="w-6 h-6 text-yellow-400" />
                            <div>
                                <h3 className="font-semibold text-slate-200">Proctoring Rules</h3>
                                <p className="text-xs text-slate-400">Stay focused, don't leave the frame</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
