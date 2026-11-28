const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static('public'));

let waitingPlayer = null; // 대기 중인 플레이어

io.on('connection', (socket) => {
    console.log(`사용자 접속: ${socket.id}`);

    // 1대1 매칭 로직
    if (!waitingPlayer) {
        waitingPlayer = socket;
        socket.emit('message', '상대를 기다리는 중입니다...');
    } else {
        const roomName = `room_${waitingPlayer.id}_${socket.id}`;
        
        waitingPlayer.join(roomName);
        socket.join(roomName);

        waitingPlayer.emit('matched', { role: 'player1', room: roomName });
        socket.emit('matched', { role: 'player2', room: roomName });

        io.to(roomName).emit('message', '매칭이 완료되었습니다! 게임을 시작하세요.');

        waitingPlayer = null;
    }

    // 게임 액션 중계
    socket.on('gameAction', (data) => {
        socket.to(data.room).emit('gameAction', data);
    });

    socket.on('disconnect', () => {
        console.log(`사용자 퇴장: ${socket.id}`);
        if (waitingPlayer === socket) {
            waitingPlayer = null;
        }
        // 상대방에게 알림 로직 추가 가능
    });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`서버 실행 중: 포트 ${PORT}`);
});
