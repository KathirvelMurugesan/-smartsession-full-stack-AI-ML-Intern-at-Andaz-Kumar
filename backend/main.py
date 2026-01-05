
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
import json
import asyncio
from ml_engine import SmartSessionAnalyzer

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global Manager for WebSockets
class ConnectionManager:
    def __init__(self):
        # Maps client_id to WebSocket
        self.active_connections: dict[str, WebSocket] = {}
        self.teacher_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket, client_id: str):
        await websocket.accept()
        self.active_connections[client_id] = websocket
        if client_id == "teacher":
            self.teacher_connections.append(websocket)

    def disconnect(self, client_id: str):
        if client_id in self.active_connections:
            ws = self.active_connections[client_id]
            if ws in self.teacher_connections:
                self.teacher_connections.remove(ws)
            del self.active_connections[client_id]

    async def broadcast_to_teachers(self, message: dict):
        for connection in self.teacher_connections:
            try:
                await connection.send_json(message)
            except:
                pass

manager = ConnectionManager()
analyzer = SmartSessionAnalyzer()

@app.get("/")
async def get():
    return {"status": "SmartSession Backend Running"}

@app.websocket("/ws/{client_id}")
async def websocket_endpoint(websocket: WebSocket, client_id: str):
    await manager.connect(websocket, client_id)
    try:
        while True:
            # Receive data (frames from student, commands from teacher?)
            data = await websocket.receive_text()
            
            # If student sending frame
            if client_id == "student":
                try:
                    payload = json.loads(data)
                    if "image" in payload:
                        # Process Frame
                        analysis = analyzer.process_frame(payload["image"])
                        
                        # Send feedback back to student (optional)
                        # await websocket.send_json(analysis)
                        
                        # Broadcast to Teacher
                        await manager.broadcast_to_teachers({
                            "student_id": client_id,
                            "timestamp": payload.get("timestamp"),
                            "analysis": analysis
                        })
                except Exception as e:
                    print(f"Error processing frame: {e}")
                    
    except WebSocketDisconnect:
        manager.disconnect(client_id)
        if client_id == "student":
             await manager.broadcast_to_teachers({"status": "Student Disconnected"})
