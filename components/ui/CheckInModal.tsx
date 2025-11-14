import React, { useState, useEffect, useRef } from 'react';
import { supabase } from '../../services/supabase';
import { useAuth } from '../../hooks/useAuth';
import { Modal } from './Modal';
import { Button } from './Button';
import { Spinner } from './Spinner';
import { Attendance } from '../../types';

interface CheckInModalProps {
    onClose: () => void;
    onActionSuccess: () => void;
    action: 'checkin' | 'checkout';
}

const CameraIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>);
const MapPinIcon = () => (<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>);

const CheckInModal: React.FC<CheckInModalProps> = ({ onClose, onActionSuccess, action }) => {
    const { userProfile } = useAuth();
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [location, setLocation] = useState<{ latitude: number; longitude: number; } | null>(null);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const streamRef = useRef<MediaStream | null>(null);
    const today = new Date().toISOString().slice(0, 10);

    useEffect(() => {
        const startCameraAndLocation = async () => {
            setLoading(true);
            setError(null);
            try {
                // Get Geolocation
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        setLocation({
                            latitude: position.coords.latitude,
                            longitude: position.coords.longitude,
                        });
                    },
                    (err) => {
                        throw new Error(`Location error: ${err.message}`);
                    }
                );

                // Start Camera
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                streamRef.current = stream;
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                }
            } catch (err: any) {
                console.error("Permission error:", err);
                setError("Camera and location permissions are required. Please enable them in your browser settings and refresh.");
            } finally {
                setLoading(false);
            }
        };

        startCameraAndLocation();

        return () => {
            // Cleanup: stop camera stream when modal closes
            if (streamRef.current) {
                streamRef.current.getTracks().forEach(track => track.stop());
            }
        };
    }, []);

    const captureAndUploadPhoto = async (): Promise<string> => {
        if (!videoRef.current || !canvasRef.current || !userProfile) {
            throw new Error("Component refs not available.");
        }

        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const context = canvas.getContext('2d');
        if (!context) throw new Error("Could not get canvas context.");

        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        return new Promise((resolve, reject) => {
            canvas.toBlob(async (blob) => {
                if (!blob) return reject(new Error("Could not create blob from canvas."));
                
                const filePath = `${userProfile.id}/${today}_${action}.jpeg`;
                const { error: uploadError } = await supabase.storage
                    .from('attendance-photos')
                    .upload(filePath, blob, { upsert: true });

                if (uploadError) return reject(uploadError);

                const { data } = supabase.storage.from('attendance-photos').getPublicUrl(filePath);
                resolve(data.publicUrl);
            }, 'image/jpeg');
        });
    };

    const handleSubmit = async () => {
        if (!userProfile || !location) {
            setError("Location not available yet. Please wait.");
            return;
        }
        setIsSubmitting(true);
        setError(null);
        
        try {
            const photoUrl = await captureAndUploadPhoto();
            const now = new Date().toLocaleTimeString('en-US', { hour12: false });

            const { data: existingRecord, error: fetchError } = await supabase
                .from('attendance')
                .select('id')
                .eq('employee_id', userProfile.id)
                .eq('date', today)
                .single();
            
            if (fetchError && fetchError.code !== 'PGRST116') throw fetchError;

            const payload: Partial<Attendance> = {
                employee_id: userProfile.id,
                date: today,
                status: 'Present',
            };

            if (action === 'checkin') {
                payload.check_in_time = now;
                payload.check_in_location = location;
                payload.check_in_photo_url = photoUrl;
            } else { // checkout
                if (!existingRecord) throw new Error("Cannot check out without checking in first.");
                payload.check_out_time = now;
                payload.check_out_location = location;
                payload.check_out_photo_url = photoUrl;
            }

            const { error: upsertError } = existingRecord
                ? await supabase.from('attendance').update(payload).eq('id', existingRecord.id)
                : await supabase.from('attendance').insert(payload);

            if (upsertError) throw upsertError;

            onActionSuccess();

        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
            console.error(err);
        } finally {
            setIsSubmitting(false);
        }
    };
    
    return (
        <Modal title={action === 'checkin' ? 'Check In' : 'Check Out'} onClose={onClose}>
            <div className="space-y-4">
                {loading && (
                    <div className="flex flex-col items-center justify-center h-64">
                        <Spinner />
                        <p className="mt-2 text-gray-500">Requesting permissions...</p>
                    </div>
                )}

                {error && <p className="p-3 bg-red-100 text-red-700 rounded-md text-sm">{error}</p>}
                
                {!loading && !error && (
                    <>
                         <div className="relative w-full bg-gray-200 dark:bg-gray-900 rounded-lg overflow-hidden aspect-video">
                            <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover"></video>
                            <canvas ref={canvasRef} className="hidden"></canvas>
                        </div>

                        <div className="flex items-center text-sm text-gray-600 dark:text-gray-300">
                           <MapPinIcon />
                            <span className="ml-2">
                                {location ? `Location: ${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}` : 'Acquiring location...'}
                            </span>
                        </div>
                    </>
                )}

                <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-2 pt-2">
                    <Button variant="outline" onClick={onClose} disabled={isSubmitting}>Cancel</Button>
                     <Button 
                        onClick={handleSubmit} 
                        disabled={loading || isSubmitting || !location || !!error}
                     >
                         {isSubmitting ? <Spinner size="sm" /> : <CameraIcon />}
                         <span className="ml-2">{isSubmitting ? 'Submitting...' : 'Capture & Submit'}</span>
                     </Button>
                </div>
            </div>
        </Modal>
    );
};

export default CheckInModal;
