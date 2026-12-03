import { useEffect, useRef, useState } from 'react';
import { useSocket } from '../SocketContext';
import { useAuth } from '../AuthContext';
import api from '../api';

const ice = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] };

export default function CallOverlay() {
  const { socket } = useSocket();
  const { user } = useAuth();
  const [incoming, setIncoming] = useState(null);
  const [active, setActive] = useState(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState('Inappropriate behaviour');
  const [details, setDetails] = useState('');
  const [reportMsg, setReportMsg] = useState('');
  const pcRef = useRef(null);
  const localRef = useRef(null);
  const remoteRef = useRef(null);
  const streamRef = useRef(null);

  const cleanup = () => {
    pcRef.current?.close();
    pcRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setActive(null);
    setIncoming(null);
  };

  const startMedia = async () => {
    const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
    streamRef.current = stream;
    if (localRef.current) localRef.current.srcObject = stream;
    return stream;
  };

  const makePc = (sessionId) => {
    const pc = new RTCPeerConnection(ice);
    pcRef.current = pc;
    streamRef.current?.getTracks().forEach((t) => pc.addTrack(t, streamRef.current));
    pc.ontrack = (e) => {
      if (remoteRef.current) remoteRef.current.srcObject = e.streams[0];
    };
    pc.onicecandidate = (e) => {
      if (e.candidate) socket.emit('webrtc_signal', { sessionId, data: { candidate: e.candidate } });
    };
    return pc;
  };

  useEffect(() => {
    if (!socket) return undefined;
    const onIncoming = (payload) => setIncoming(payload);
    const onSignal = async ({ data, sessionId }) => {
      const pc = pcRef.current;
      if (!pc) return;
      if (data.offer) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.offer));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        socket.emit('webrtc_signal', { sessionId, data: { answer } });
      } else if (data.answer) {
        await pc.setRemoteDescription(new RTCSessionDescription(data.answer));
      } else if (data.candidate) {
        await pc.addIceCandidate(new RTCIceCandidate(data.candidate));
      }
    };
    const onPeerJoined = async ({ sessionId }) => {
      if (!active || active.sessionId !== sessionId) return;
      const pc = makePc(sessionId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('webrtc_signal', { sessionId, data: { offer } });
    };
    const onEnd = () => cleanup();
    socket.on('incoming_call', onIncoming);
    socket.on('webrtc_signal', onSignal);
    socket.on('peer_joined', onPeerJoined);
    socket.on('call_ended', onEnd);
    socket.on('call_rejected', onEnd);
    socket.on('peer_left', onEnd);
    return () => {
      socket.off('incoming_call', onIncoming);
      socket.off('webrtc_signal', onSignal);
      socket.off('peer_joined', onPeerJoined);
      socket.off('call_ended', onEnd);
      socket.off('call_rejected', onEnd);
      socket.off('peer_left', onEnd);
    };
  }, [socket, active, user]);

  useEffect(() => {
    const handler = async (e) => {
      const session = e.detail;
      try {
        await startMedia();
        socket.emit('join_session_call', { sessionId: session._id }, async (res) => {
          if (res?.error) {
            cleanup();
            alert(res.error);
            return;
          }
          setActive({ sessionId: session._id, title: session.title, other: session.otherName });
          socket.emit('call_user', { sessionId: session._id });
        });
      } catch (err) {
        alert('Allow camera and microphone to start the video call.');
      }
    };
    window.addEventListener('skillswap-start-call', handler);
    return () => window.removeEventListener('skillswap-start-call', handler);
  }, [socket]);

  const accept = async () => {
    try {
      await startMedia();
      socket.emit('join_session_call', { sessionId: incoming.sessionId }, (res) => {
        if (res?.error) {
          alert(res.error);
          return;
        }
        makePc(incoming.sessionId);
        setActive({ sessionId: incoming.sessionId, title: incoming.title, other: incoming.name });
        setIncoming(null);
      });
    } catch (err) {
      alert('Allow camera and microphone to join the video call.');
    }
  };

  const reject = () => {
    socket.emit('call_rejected', { sessionId: incoming.sessionId, to: incoming.from });
    setIncoming(null);
  };

  const hangup = () => {
    if (active) socket.emit('leave_session_call', { sessionId: active.sessionId });
    cleanup();
  };

  const submitReport = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/reports', {
        sessionId: active.sessionId,
        reason,
        details
      });
      setReportMsg(data.message);
      setTimeout(() => setReportOpen(false), 900);
    } catch (err) {
      setReportMsg(err.response?.data?.message || 'Could not send report.');
    }
  };

  return (
    <>
      {incoming && !active ? (
        <div className="modal-back">
          <div className="modal">
            <h3>Incoming session call</h3>
            <p>
              {incoming.name} is calling for “{incoming.title}”. Camera and microphone will be used.
            </p>
            <div className="actions">
              <button type="button" className="btn btn-ok btn-sm" onClick={accept}>
                Accept
              </button>
              <button type="button" className="btn btn-danger btn-sm" onClick={reject}>
                Decline
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {active ? (
        <div className="call-overlay">
          <div className="call-stage">
            <video ref={remoteRef} autoPlay playsInline className="call-remote" />
            <video ref={localRef} autoPlay playsInline muted className="call-local" />
            <div className="call-bar">
              <span>{active.title} · {active.other || 'Matched partner'}</span>
              <div className="actions" style={{ margin: 0 }}>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setReportOpen(true); setReportMsg(''); }}>
                  Report
                </button>
                <button type="button" className="btn btn-danger btn-sm" onClick={hangup}>
                  End call
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {reportOpen ? (
        <div className="modal-back" style={{ zIndex: 80 }}>
          <div className="modal">
            <h3>Report misuse</h3>
            <p>Tell us what went wrong in this learning session. The other person will not see your written details.</p>
            <form onSubmit={submitReport}>
              <div className="field">
                <label>Reason</label>
                <select value={reason} onChange={(e) => setReason(e.target.value)}>
                  <option>Inappropriate behaviour</option>
                  <option>Harassment</option>
                  <option>Did not use camera / microphone fairly</option>
                  <option>Off-topic or unsafe content</option>
                  <option>Other</option>
                </select>
              </div>
              <div className="field">
                <label>Details</label>
                <textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
              </div>
              {reportMsg ? <div className="banner ok">{reportMsg}</div> : null}
              <div className="actions">
                <button type="submit" className="btn btn-primary btn-sm">
                  Submit report
                </button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReportOpen(false)}>
                  Close
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </>
  );
}
