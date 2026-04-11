let waitingUsers = [];

module.exports = function(io) {
  io.on('connection', (socket) => {
    console.log('User connected:', socket.id);
    let currentPeer = null;

    const findPeer = () => {
      // If someone is waiting, pair them
      if (waitingUsers.length > 0) {
        const peer = waitingUsers.shift();
        
        // Ensure peer is still connected
        if (peer.connected) {
          currentPeer = peer.id;
          peer.currentPeer = socket.id;

          // Tell both they found a match
          // We assign 'initiator: true' to the one who has been waiting
          peer.emit('peer_found', { peerId: socket.id, initiator: true });
          socket.emit('peer_found', { peerId: peer.id, initiator: false });
        } else {
          // If peer disconnected while waiting, try again
          findPeer();
        }
      } else {
        // No one waiting, join queue
        waitingUsers.push(socket);
        socket.emit('waiting_for_peer');
      }
    };

    // Client requests to start finding
    socket.on('start_matching', () => {
      socket.currentPeer = null;
      findPeer();
    });

    socket.on('signal', (data) => {
      // data contains { target: 'peerId', signal: ... }
      if (data.target) {
        io.to(data.target).emit('signal', {
          sender: socket.id,
          signal: data.signal
        });
      }
    });

    socket.on('chat_message', (payload) => {
      if (socket.currentPeer) {
        // Forward text payload to connected peer
        io.to(socket.currentPeer).emit('chat_message', {
          text: payload.text,
          sender: 'stranger'
        });
      }
    });

    socket.on('next', () => {
      // Client wants to skip current peer
      const peerId = socket.currentPeer;
      if (peerId) {
        io.to(peerId).emit('peer_disconnected');
        
        // The peer will also likely call start_matching if they want, 
        // but for now we just notify them.
        
        // Lookup the peer socket to nullify its currentPeer
        const peerSocket = io.sockets.sockets.get(peerId);
        if (peerSocket) {
          peerSocket.currentPeer = null;
        }
        
        socket.currentPeer = null;
      } else {
        // Remove from waiting queue if they are skipping while waiting (cancel)
        waitingUsers = waitingUsers.filter(u => u.id !== socket.id);
      }
      
      // Immediately start matching again
      findPeer();
    });

    socket.on('end_chat', () => {
      const peerId = socket.currentPeer;
      if (peerId) {
        io.to(peerId).emit('peer_disconnected');
        const peerSocket = io.sockets.sockets.get(peerId);
        if (peerSocket) peerSocket.currentPeer = null;
      }
      socket.currentPeer = null;
      waitingUsers = waitingUsers.filter(u => u.id !== socket.id);
    });

    socket.on('disconnect', () => {
      console.log('User disconnected:', socket.id);
      waitingUsers = waitingUsers.filter(u => u.id !== socket.id);
      if (socket.currentPeer) {
        io.to(socket.currentPeer).emit('peer_disconnected');
        const peerSocket = io.sockets.sockets.get(socket.currentPeer);
        if (peerSocket) peerSocket.currentPeer = null;
      }
    });
  });
};
