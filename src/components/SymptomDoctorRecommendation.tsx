import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Stethoscope, Mic, ChevronRight, AlertCircle, CheckCircle2, X, Calendar, Square } from 'lucide-react';
import { Doctor, UserSession } from '../types';

// Debounce hook for performance optimization
function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}

interface SymptomDoctorRecommendationProps {
  session: UserSession | null;
  onBookDoctor: (doctor: Doctor) => void;
}

export default function SymptomDoctorRecommendation({ session, onBookDoctor }: SymptomDoctorRecommendationProps) {
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [availableSymptoms, setAvailableSymptoms] = useState<string[]>([]);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [recommendation, setRecommendation] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [micStatus, setMicStatus] = useState<'idle' | 'listening' | 'processing' | 'stopped'>('idle');
  const [transcript, setTranscript] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [matchedSymptomsLive, setMatchedSymptomsLive] = useState<string[]>([]);
  const recognitionRef = useRef<any>(null);

  // Debounce live transcript for performance (300ms)
  const debouncedLiveTranscript = useDebounce(liveTranscript, 300);

  // Fetch available symptoms on component mount
  useEffect(() => {
    fetch('/api/symptoms')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setAvailableSymptoms(data.map((s: any) => s.symptom_name));
        }
      })
      .catch(err => {
        console.error('Error fetching symptoms:', err);
      });
  }, []);

  // Memoized available symptoms to avoid unnecessary recalculations
  const memoizedAvailableSymptoms = useMemo(() => availableSymptoms, [availableSymptoms]);

  // Use debounced transcript for symptom matching to prevent excessive operations
  useEffect(() => {
    if (debouncedLiveTranscript && isListening) {
      const matchedSymptoms = matchSymptomsFromSpeech(debouncedLiveTranscript.toLowerCase(), memoizedAvailableSymptoms);
      setMatchedSymptomsLive(matchedSymptoms);
      
      // Auto-select symptoms in real-time
      if (matchedSymptoms.length > 0) {
        const newSymptoms = matchedSymptoms.filter(symptom => !selectedSymptoms.includes(symptom));
        
        if (newSymptoms.length > 0) {
          setSelectedSymptoms(prev => [...prev, ...newSymptoms]);
          console.log('[VOICE] Real-time added symptoms:', newSymptoms);
          setError('');
        }
      }
    }
  }, [debouncedLiveTranscript, isListening, selectedSymptoms, memoizedAvailableSymptoms]);

  // Toggle symptom selection
  const toggleSymptom = (symptom: string) => {
    if (selectedSymptoms.includes(symptom)) {
      setSelectedSymptoms(selectedSymptoms.filter(s => s !== symptom));
    } else {
      setSelectedSymptoms([...selectedSymptoms, symptom]);
    }
  };

  // Voice recognition using Web Speech API
  const startVoiceRecognition = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      setError('Voice recognition is not supported in your browser. Please use Chrome or Edge.');
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    const recognition = new SpeechRecognition();

    recognition.continuous = true; // Enable continuous mode for real-time recognition
    recognition.interimResults = true; // Enable interim results
    recognition.lang = 'en-US';

    recognition.onstart = () => {
      setIsListening(true);
      setMicStatus('listening');
      setTranscript('');
      setLiveTranscript('');
      setMatchedSymptomsLive([]);
      setError('');
      console.log('[VOICE] Recognition started (continuous mode)');
    };

    recognition.onresult = (event: any) => {
      setMicStatus('processing');
      const interimTranscript = Array.from(event.results)
        .map((result: any) => result[0].transcript)
        .join('');
      
      setTranscript(interimTranscript);
      setLiveTranscript(interimTranscript);
      
      console.log('[VOICE] Interim transcript:', interimTranscript);
      setMicStatus('listening');
    };

    recognition.onend = () => {
      setIsListening(false);
      setMicStatus('stopped');
      console.log('[VOICE] Recognition ended');
      
      // Final processing
      if (transcript) {
        console.log('[VOICE] Final transcript:', transcript);
        const finalMatched = matchSymptomsFromSpeech(transcript.toLowerCase(), memoizedAvailableSymptoms);
        
        if (finalMatched.length > 0) {
          const newSymptoms = finalMatched.filter(symptom => !selectedSymptoms.includes(symptom));
          
          if (newSymptoms.length > 0) {
            setSelectedSymptoms(prev => [...prev, ...newSymptoms]);
            console.log('[VOICE] Final added symptoms:', newSymptoms);
          }
        }
      }
      
      setLiveTranscript('');
      setMatchedSymptomsLive([]);
    };

    recognition.onerror = (event: any) => {
      setIsListening(false);
      setMicStatus('stopped');
      console.error('[VOICE] Recognition error:', event.error);
      setError('Voice recognition error: ' + event.error);
      setLiveTranscript('');
      setMatchedSymptomsLive([]);
    };

    recognitionRef.current = recognition;
    recognition.start();
  };

  // Stop voice recognition
  const stopVoiceRecognition = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
      setIsListening(false);
      setMicStatus('stopped');
      console.log('[VOICE] Recognition stopped manually');
    }
  };

  // Clear transcript
  const clearTranscript = () => {
    setTranscript('');
    setLiveTranscript('');
    setMatchedSymptomsLive([]);
  };

  // Memoized symptom matching algorithm with strict priority levels
  const matchSymptomsFromSpeech = useCallback((speechText: string, symptoms: string[]): string[] => {
    const matched = new Set<string>();
    const speechLower = speechText.toLowerCase().trim();
    
    // Remove common prefixes
    const cleanedSpeech = speechLower.replace(/^(i have|i'm|i am|i've got|i got|my|the|a|an)\s+/i, '');
    
    // Level 1: Exact Phrase Match (highest priority)
    symptoms.forEach(symptom => {
      const symptomLower = symptom.toLowerCase();
      if (cleanedSpeech === symptomLower || speechLower.includes(` ${symptomLower} `) || speechLower.endsWith(` ${symptomLower}`) || speechLower.startsWith(`${symptomLower} `)) {
        matched.add(symptom);
      }
    });
    
    // Level 2: Exact Symptom Match with variations
    const variations: Record<string, string[]> = {
      'headache': ['head ache', 'head pain', 'migraine'],
      'stomach pain': ['abdominal pain', 'belly pain', 'tummy pain'],
      'skin rash': ['rash', 'skin irritation'],
      'shortness of breath': ['breathless', 'can\'t breathe', 'difficulty breathing'],
      'chest pain': ['chest discomfort', 'heart pain'],
      'nausea': ['feeling sick', 'sick to stomach'],
      'vomiting': ['throwing up', 'throw up'],
      'fever': ['high temperature', 'hot', 'temperature'],
      'cough': ['coughing'],
      'sore throat': ['throat pain', 'throat hurts'],
      'joint pain': ['joint ache', 'aching joints'],
      'back pain': ['back ache', 'back hurts'],
      'muscle pain': ['muscle ache', 'sore muscles'],
      'fatigue': ['tired', 'exhausted', 'weakness'],
      'dizziness': ['dizzy', 'lightheaded'],
      'numbness': ['numb', 'tingling'],
      'swelling': ['swollen', 'inflamed'],
      'itching': ['itchy', 'scratchy'],
      'frequent urination': ['peeing often', 'urinating often'],
      'blurred vision': ['blurry vision', 'can\'t see clearly'],
      'ear pain': ['ear ache', 'ear hurts'],
      'hearing loss': ['can\'t hear', 'deaf'],
      'constipation': ['can\'t poop', 'difficulty pooping'],
      'diarrhea': ['loose stool', 'running stomach'],
    };
    
    symptoms.forEach(symptom => {
      const symptomLower = symptom.toLowerCase();
      if (variations[symptomLower]) {
        if (variations[symptomLower].some(variation => cleanedSpeech.includes(variation))) {
          matched.add(symptom);
        }
      }
    });
    
    // Level 3: Token Match (only if no exact match found)
    if (matched.size === 0) {
      const words = cleanedSpeech.split(/\s+/);
      symptoms.forEach(symptom => {
        const symptomLower = symptom.toLowerCase();
        const symptomWords = symptomLower.split(/\s+/);
        
        // Check if all symptom words appear in speech in order
        let wordIndex = 0;
        let matchedAll = true;
        
        for (const symptomWord of symptomWords) {
          const foundIndex = words.indexOf(symptomWord, wordIndex);
          if (foundIndex === -1) {
            matchedAll = false;
            break;
          }
          wordIndex = foundIndex + 1;
        }
        
        if (matchedAll && symptomWords.length > 1) {
          matched.add(symptom);
        }
      });
    }
    
    // Level 4: High Confidence Fuzzy Match (only if no other matches)
    if (matched.size === 0) {
      symptoms.forEach(symptom => {
        const symptomLower = symptom.toLowerCase();
        
        // Calculate similarity score
        const similarity = calculateSimilarity(cleanedSpeech, symptomLower);
        if (similarity > 0.9) {
          matched.add(symptom);
        }
      });
    }
    
    return Array.from(matched);
  }, []);

  // Calculate similarity between two strings (for fuzzy matching)
  const calculateSimilarity = (str1: string, str2: string): number => {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  };

  // Levenshtein distance for fuzzy matching
  const levenshteinDistance = (str1: string, str2: string): number => {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    
    return matrix[str2.length][str1.length];
  };

  // Get doctor recommendations
  const getRecommendations = async () => {
    const requestStartTime = Date.now();
    let loadingTimeoutId: number | null = null;
    
    if (selectedSymptoms.length === 0) {
      setError('Please select at least one symptom.');
      return;
    }

    setLoading(true);
    setError('');
    setRecommendation(null);

    console.log('[FRONTEND] === RECOMMENDATION REQUEST START ===');
    console.log('[FRONTEND] Selected symptoms:', selectedSymptoms);
    console.log('[FRONTEND] Request start time:', new Date(requestStartTime).toISOString());

    // Safety timeout: Force loading to false after 30 seconds
    loadingTimeoutId = window.setTimeout(() => {
      console.error('[FRONTEND] === LOADING TIMEOUT TRIGGERED ===');
      console.error('[FRONTEND] Request took longer than 30 seconds, forcing loading to false');
      setLoading(false);
      setError('Request timed out. Please try again.');
    }, 30000);

    try {
      const payload = { symptoms: selectedSymptoms };
      console.log('[FRONTEND] Request payload:', payload);
      
      const response = await fetch('/api/symptoms/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const responseTime = Date.now();
      console.log('[FRONTEND] Response received at:', new Date(responseTime).toISOString());
      console.log('[FRONTEND] Response status:', response.status);
      console.log('[FRONTEND] Response OK:', response.ok);

      const data = await response.json();
      console.log('[FRONTEND] Response data:', data);

      if (!response.ok) {
        console.error('[FRONTEND] Recommendation API error:', data);
        throw new Error(data.error || data.details || 'Failed to get recommendations.');
      }

      // Validate response structure
      console.log('[FRONTEND] Validating response structure...');
      if (!data.recommendedSpecialty) {
        console.error('[FRONTEND] === RESPONSE STRUCTURE ERROR ===');
        console.error('[FRONTEND] Missing recommendedSpecialty in response');
        throw new Error('Invalid response structure: Missing recommendedSpecialty');
      }

      if (!Array.isArray(data.recommendedDoctors)) {
        console.error('[FRONTEND] === RESPONSE STRUCTURE ERROR ===');
        console.error('[FRONTEND] recommendedDoctors is not an array');
        throw new Error('Invalid response structure: recommendedDoctors must be an array');
      }

      if (!Array.isArray(data.matchedSymptoms)) {
        console.error('[FRONTEND] === RESPONSE STRUCTURE ERROR ===');
        console.error('[FRONTEND] matchedSymptoms is not an array');
        throw new Error('Invalid response structure: matchedSymptoms must be an array');
      }

      if (!data.ranking || typeof data.ranking !== 'object') {
        console.error('[FRONTEND] === RESPONSE STRUCTURE ERROR ===');
        console.error('[FRONTEND] ranking is not an object');
        throw new Error('Invalid response structure: ranking must be an object');
      }

      console.log('[FRONTEND] Response structure validated successfully');
      console.log('[FRONTEND] Checking for empty results...');
      
      // Handle empty results gracefully
      if (data.recommendedDoctors.length === 0) {
        console.warn('[FRONTEND] === EMPTY RESULTS WARNING ===');
        console.warn('[FRONTEND] No doctors found for recommended specialty:', data.recommendedSpecialty);
        setRecommendation(data);
        setError(`No doctors currently available for ${data.recommendedSpecialty}. Please try a different specialty or contact the hospital.`);
      } else {
        console.log('[FRONTEND] Found', data.recommendedDoctors.length, 'doctors');
        console.log('[FRONTEND] Setting recommendation state');
        setRecommendation(data);
      }
      
      const executionTime = Date.now() - requestStartTime;
      console.log(`[FRONTEND] === RECOMMENDATION REQUEST SUCCESS ===`);
      console.log(`[FRONTEND] Total execution time: ${executionTime}ms`);
    } catch (err: any) {
      const errorTime = Date.now();
      console.error('[FRONTEND] === RECOMMENDATION REQUEST ERROR ===');
      console.error('[FRONTEND] Error time:', new Date(errorTime).toISOString());
      console.error('[FRONTEND] Error message:', err.message);
      console.error('[FRONTEND] Error stack:', err.stack);
      setError(err.message || 'Failed to get recommendations. Please try again.');
    } finally {
      if (loadingTimeoutId) {
        window.clearTimeout(loadingTimeoutId);
      }
      
      const finallyTime = Date.now();
      console.log('[FRONTEND] === RECOMMENDATION REQUEST FINALLY ===');
      console.log('[FRONTEND] Finally block executed at:', new Date(finallyTime).toISOString());
      console.log('[FRONTEND] Setting loading to false');
      setLoading(false);
      console.log('[FRONTEND] Loading state set to false');
    }
  };

  // Clear selection
  const clearSelection = () => {
    setSelectedSymptoms([]);
    setRecommendation(null);
    setError('');
    setTranscript('');
  };

  return (
    <div className="bg-gradient-to-br from-blue-50 to-indigo-50 py-16 text-left" id="symptom-recommendation-container">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-12">
          <p className="text-xs font-bold text-blue-600 font-mono uppercase tracking-widest">AI-Powered Care</p>
          <h2 className="text-3xl font-sans font-black text-slate-900 sm:text-4xl mt-1">Find the Right Doctor</h2>
          <div className="h-1 w-16 bg-blue-600 mx-auto mt-4 rounded-full"></div>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed font-medium">
            Describe your symptoms and our intelligent system will recommend the most suitable specialists for your condition.
          </p>
        </div>

        {/* Main Content */}
        <div className="bg-white border border-slate-200 rounded-[28px] shadow-sm overflow-hidden">
          
          {/* Voice Input Section */}
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 p-8 text-white">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div className="flex-1">
                <h3 className="text-xl font-bold mb-2 flex items-center space-x-2">
                  <Mic className="h-6 w-6" />
                  <span>Voice Symptom Entry</span>
                </h3>
                <p className="text-blue-100 text-sm">
                  Click the microphone and speak your symptoms. Our system will automatically detect and select relevant symptoms.
                </p>
                
                {/* Microphone Status Indicator */}
                <div className="mt-2 flex items-center space-x-2">
                  <div className={`w-2 h-2 rounded-full ${
                    micStatus === 'listening' ? 'bg-green-400 animate-pulse' :
                    micStatus === 'processing' ? 'bg-yellow-400 animate-pulse' :
                    micStatus === 'stopped' ? 'bg-red-400' :
                    'bg-gray-400'
                  }`}></div>
                  <p className="text-xs font-semibold uppercase tracking-wider">
                    {micStatus === 'listening' ? 'Listening...' :
                     micStatus === 'processing' ? 'Processing...' :
                     micStatus === 'stopped' ? 'Stopped' :
                     'Idle'}
                  </p>
                </div>
                
                {transcript && (
                  <div className="mt-3 bg-white/20 rounded-lg p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold">You said:</p>
                      <button
                        onClick={clearTranscript}
                        className="text-xs text-blue-200 hover:text-white flex items-center space-x-1"
                      >
                        <X className="h-3 w-3" />
                        <span>Clear</span>
                      </button>
                    </div>
                    <p className="text-sm italic">"{transcript}"</p>
                  </div>
                )}
              </div>
              <div className="flex items-center space-x-3">
                {!isListening ? (
                  <button
                    onClick={startVoiceRecognition}
                    className="flex items-center space-x-2 px-6 py-4 rounded-xl font-bold text-sm uppercase tracking-wider transition-all bg-white text-blue-600 hover:bg-blue-50"
                    id="voice-symptom-button"
                  >
                    <Mic className="h-5 w-5" />
                    <span>Start Voice Input</span>
                  </button>
                ) : (
                  <button
                    onClick={stopVoiceRecognition}
                    className="flex items-center space-x-2 px-6 py-4 rounded-xl font-bold text-sm uppercase tracking-wider transition-all bg-red-500 hover:bg-red-600 animate-pulse"
                    id="stop-voice-button"
                  >
                    <Square className="h-5 w-5" />
                    <span>Stop Recording</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Symptom Selection */}
          <div className="p-8">
            <div className="mb-6">
              <h4 className="text-lg font-bold text-slate-900 mb-2">Select Your Symptoms</h4>
              <p className="text-sm text-slate-500">Choose all symptoms that apply to your condition</p>
            </div>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 p-4 rounded-xl text-sm flex items-start space-x-2">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Symptom Pills */}
            <div className="flex flex-wrap gap-2 mb-6">
              {availableSymptoms.map((symptom) => (
                <button
                  key={symptom}
                  onClick={() => toggleSymptom(symptom)}
                  className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider transition-all cursor-pointer ${
                    selectedSymptoms.includes(symptom)
                      ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                      : matchedSymptomsLive.includes(symptom) && isListening
                      ? 'bg-emerald-500 text-white shadow-md shadow-emerald-500/20 animate-pulse'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200 border border-slate-200'
                  }`}
                  id={`symptom-pill-${symptom.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {symptom}
                </button>
              ))}
            </div>

            {/* Live Transcript Display */}
            {isListening && liveTranscript && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 mb-6">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                  <p className="text-xs font-bold text-emerald-900 uppercase tracking-wider">Listening...</p>
                </div>
                <p className="text-sm text-emerald-700 italic">"{liveTranscript}"</p>
                {matchedSymptomsLive.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {matchedSymptomsLive.map((symptom) => (
                      <span key={symptom} className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded text-xs font-semibold">
                        ✓ {symptom}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Selected Symptoms Summary */}
            {selectedSymptoms.length > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-1">
                      Selected Symptoms ({selectedSymptoms.length})
                    </p>
                    <p className="text-sm text-blue-700">
                      {selectedSymptoms.join(', ')}
                    </p>
                  </div>
                  <button
                    onClick={clearSelection}
                    className="text-blue-600 hover:text-blue-800 text-sm font-semibold flex items-center space-x-1"
                    id="clear-symptoms-btn"
                  >
                    <X className="h-4 w-4" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            )}

            {/* Get Recommendations Button */}
            <div className="flex space-x-4">
              <button
                onClick={getRecommendations}
                disabled={selectedSymptoms.length === 0 || loading}
                className="flex-1 py-4 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold uppercase tracking-widest rounded-xl transition-all hover:shadow-lg hover:shadow-blue-600/10 disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
                id="get-recommendations-btn"
              >
                {loading ? (
                  <>
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Stethoscope className="h-5 w-5" />
                    <span>{selectedSymptoms.length > 0 ? 'Get Doctor Recommendations' : 'Select Symptoms First'}</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Recommendation Results */}
          {recommendation && (
            <div className="border-t border-slate-200 p-8 bg-slate-50">
              <div className="flex items-center space-x-2 mb-6">
                <CheckCircle2 className="h-6 w-6 text-emerald-600" />
                <h3 className="text-xl font-bold text-slate-900">Recommended Specialists</h3>
              </div>

              <div className="bg-white border border-emerald-200 rounded-2xl p-6 mb-6">
                <p className="text-sm text-slate-600 mb-2">Based on your symptoms, we recommend:</p>
                <p className="text-2xl font-bold text-emerald-700">{recommendation.recommendedSpecialty}</p>
                
                {/* Show matched symptoms */}
                {recommendation.matchedSymptoms && recommendation.matchedSymptoms.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-emerald-100">
                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2">Matched Symptoms</p>
                    <div className="flex flex-wrap gap-2">
                      {recommendation.matchedSymptoms.map((symptom: string) => (
                        <span key={symptom} className="px-3 py-1 bg-emerald-50 text-emerald-700 rounded-lg text-xs font-semibold">
                          {symptom}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Show ranking if available */}
                {recommendation.ranking && Object.keys(recommendation.ranking as Record<string, number>).length > 1 && (
                  <div className="mt-4 pt-4 border-t border-emerald-100">
                    <p className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2">Specialty Ranking</p>
                    <div className="space-y-1">
                      {Object.entries(recommendation.ranking as Record<string, number>)
                        .sort((a, b) => b[1] - a[1])
                        .map(([specialty, count]) => (
                          <div key={specialty} className="flex items-center justify-between text-xs">
                            <span className="text-emerald-700">{specialty}</span>
                            <span className="font-bold text-emerald-600">{count} match{count > 1 ? 'es' : ''}</span>
                          </div>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <h4 className="text-lg font-bold text-slate-900 mb-4">
                  Available Doctors ({recommendation.recommendedDoctors.length})
                </h4>
                
                {recommendation.recommendedDoctors.length === 0 ? (
                  <div className="text-center py-8 bg-slate-100 rounded-xl border border-dashed border-slate-300">
                    <Stethoscope className="h-12 w-12 text-slate-400 mx-auto mb-3" />
                    <p className="text-slate-600 font-semibold">No doctors available in this specialty at the moment.</p>
                    <p className="text-slate-500 text-sm mt-1">Please try a different symptom combination or contact our reception.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {recommendation.recommendedDoctors.map((doctor: Doctor) => (
                      <div
                        key={doctor.doctor_id}
                        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-shadow"
                        id={`recommended-doctor-${doctor.doctor_id}`}
                      >
                        <div className="flex items-start space-x-4">
                          <img
                            src={doctor.photo_url || "https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&q=80&w=400"}
                            alt={doctor.doctor_name}
                            className="w-16 h-16 object-cover rounded-xl border border-slate-100"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1">
                            <h5 className="font-bold text-slate-900 text-sm">{doctor.doctor_name}</h5>
                            <p className="text-xs text-blue-600 font-semibold uppercase tracking-wider">{doctor.specialization}</p>
                            {doctor.qualification && (
                              <p className="text-xs text-slate-500 mt-1">
                                <strong>Qualification:</strong> {doctor.qualification}
                              </p>
                            )}
                            {doctor.experience_years && (
                              <p className="text-xs text-slate-500 mt-1">
                                <strong>Experience:</strong> {doctor.experience_years} years
                              </p>
                            )}
                            <p className="text-xs text-slate-500 mt-2">
                              <strong>Days:</strong> {doctor.available_days.slice(0, 2).join(', ')}
                              {doctor.available_days.length > 2 && ` +${doctor.available_days.length - 2} more`}
                            </p>
                            <p className="text-xs text-slate-500 mt-1">
                              <strong>Slots:</strong> {doctor.available_slots.slice(0, 2).join(', ')}
                              {doctor.available_slots.length > 2 && ` +${doctor.available_slots.length - 2} more`}
                            </p>
                            {doctor.consultation_fee && (
                              <p className="text-xs text-emerald-600 font-semibold mt-2">
                                <strong>Fee:</strong> ₹{doctor.consultation_fee}
                              </p>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => onBookDoctor(doctor)}
                          className="mt-4 w-full py-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold uppercase tracking-widest rounded-xl transition-all flex items-center justify-center space-x-2"
                          id={`book-recommended-${doctor.doctor_id}`}
                        >
                          <Calendar className="h-4 w-4" />
                          <span>Book Appointment</span>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
