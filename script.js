/**
 * Text to Speech Converter
 * Uses Web Speech API for speech synthesis
 */

class TextToSpeech {
    constructor() {
        this.synth = window.speechSynthesis;
        this.voices = [];
        this.currentUtterance = null;
        this.audioChunks = [];
        this.mediaRecorder = null;
        this.audioStream = null;

        // DOM Elements
        this.textInput = document.getElementById('text-input');
        this.voiceSelect = document.getElementById('voice-select');
        this.rateInput = document.getElementById('rate');
        this.pitchInput = document.getElementById('pitch');
        this.volumeInput = document.getElementById('volume');
        this.rateValue = document.getElementById('rate-value');
        this.pitchValue = document.getElementById('pitch-value');
        this.volumeValue = document.getElementById('volume-value');
        this.speakBtn = document.getElementById('speak-btn');
        this.stopBtn = document.getElementById('stop-btn');
        this.downloadBtn = document.getElementById('download-btn');
        this.status = document.getElementById('status');

        this.init();
    }

    init() {
        // Check for speech synthesis support
        if (!('speechSynthesis' in window)) {
            this.showStatus('Sorry, your browser does not support text-to-speech.', 'error');
            this.speakBtn.disabled = true;
            return;
        }

        // Load voices
        this.loadVoices();
        
        // Voices may load asynchronously
        if (speechSynthesis.onvoiceschanged !== undefined) {
            speechSynthesis.onvoiceschanged = () => this.loadVoices();
        }

        // Event listeners
        this.speakBtn.addEventListener('click', () => this.speak());
        this.stopBtn.addEventListener('click', () => this.stop());
        this.downloadBtn.addEventListener('click', () => this.download());

        // Slider value updates
        this.rateInput.addEventListener('input', (e) => {
            this.rateValue.textContent = e.target.value;
        });
        this.pitchInput.addEventListener('input', (e) => {
            this.pitchValue.textContent = e.target.value;
        });
        this.volumeInput.addEventListener('input', (e) => {
            this.volumeValue.textContent = e.target.value;
        });

        // Check for audio recording support
        this.checkRecordingSupport();
    }

    loadVoices() {
        this.voices = this.synth.getVoices();
        
        // Clear and populate voice select
        this.voiceSelect.innerHTML = '';
        
        // Sort voices by language and name
        const sortedVoices = this.voices.sort((a, b) => {
            if (a.lang === b.lang) {
                return a.name.localeCompare(b.name);
            }
            return a.lang.localeCompare(b.lang);
        });

        // Group voices by language
        const voicesByLang = {};
        sortedVoices.forEach(voice => {
            const lang = voice.lang.split('-')[0];
            if (!voicesByLang[lang]) {
                voicesByLang[lang] = [];
            }
            voicesByLang[lang].push(voice);
        });

        // Create optgroups
        Object.keys(voicesByLang).sort().forEach(lang => {
            const optgroup = document.createElement('optgroup');
            optgroup.label = this.getLanguageName(lang);
            
            voicesByLang[lang].forEach(voice => {
                const option = document.createElement('option');
                option.value = voice.name;
                option.textContent = `${voice.name} ${voice.default ? '(Default)' : ''}`;
                optgroup.appendChild(option);
            });
            
            this.voiceSelect.appendChild(optgroup);
        });

        // Select default voice
        const defaultVoice = sortedVoices.find(v => v.default) || sortedVoices[0];
        if (defaultVoice) {
            this.voiceSelect.value = defaultVoice.name;
        }
    }

    getLanguageName(langCode) {
        const languages = {
            'en': 'English',
            'es': 'Spanish',
            'fr': 'French',
            'de': 'German',
            'it': 'Italian',
            'pt': 'Portuguese',
            'ru': 'Russian',
            'ja': 'Japanese',
            'ko': 'Korean',
            'zh': 'Chinese',
            'ar': 'Arabic',
            'hi': 'Hindi',
            'nl': 'Dutch',
            'pl': 'Polish',
            'tr': 'Turkish',
            'sv': 'Swedish',
            'da': 'Danish',
            'fi': 'Finnish',
            'no': 'Norwegian',
            'cs': 'Czech',
            'el': 'Greek',
            'he': 'Hebrew',
            'th': 'Thai',
            'vi': 'Vietnamese',
            'id': 'Indonesian',
            'ms': 'Malay',
            'uk': 'Ukrainian',
            'ro': 'Romanian',
            'hu': 'Hungarian'
        };
        return languages[langCode] || langCode.toUpperCase();
    }

    async checkRecordingSupport() {
        // Check if we can capture audio output for download
        if (navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) {
            this.downloadBtn.disabled = false;
            this.canRecord = true;
        } else {
            this.canRecord = false;
            this.downloadBtn.title = 'Audio download not supported in this browser';
        }
    }

    async speak() {
        const text = this.textInput.value.trim();
        
        if (!text) {
            this.showStatus('Please enter some text to speak.', 'error');
            return;
        }

        // Cancel any ongoing speech
        this.synth.cancel();

        // Create utterance
        this.currentUtterance = new SpeechSynthesisUtterance(text);
        
        // Set voice
        const selectedVoiceName = this.voiceSelect.value;
        const voice = this.voices.find(v => v.name === selectedVoiceName);
        if (voice) {
            this.currentUtterance.voice = voice;
        }

        // Set parameters
        this.currentUtterance.rate = parseFloat(this.rateInput.value);
        this.currentUtterance.pitch = parseFloat(this.pitchInput.value);
        this.currentUtterance.volume = parseFloat(this.volumeInput.value);

        // Event handlers
        this.currentUtterance.onstart = () => {
            this.showStatus('Speaking...', 'info');
            this.speakBtn.classList.add('speaking');
            this.speakBtn.disabled = true;
        };

        this.currentUtterance.onend = () => {
            this.showStatus('Finished speaking!', 'success');
            this.speakBtn.classList.remove('speaking');
            this.speakBtn.disabled = false;
        };

        this.currentUtterance.onerror = (event) => {
            if (event.error !== 'canceled') {
                this.showStatus(`Error: ${event.error}`, 'error');
            }
            this.speakBtn.classList.remove('speaking');
            this.speakBtn.disabled = false;
        };

        // Speak
        this.synth.speak(this.currentUtterance);
    }

    stop() {
        this.synth.cancel();
        this.speakBtn.classList.remove('speaking');
        this.speakBtn.disabled = false;
        this.showStatus('Stopped.', 'info');
    }

    async download() {
        const text = this.textInput.value.trim();
        
        if (!text) {
            this.showStatus('Please enter some text first.', 'error');
            return;
        }

        this.showStatus('Note: Web Speech API does not support direct audio export. Use a screen/audio recorder to capture the output.', 'info');
        
        // Alternative: Create a text file with the content
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'tts-text.txt';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    showStatus(message, type = 'info') {
        this.status.textContent = message;
        this.status.className = `status show ${type}`;
        
        // Auto-hide after 5 seconds for success messages
        if (type === 'success') {
            setTimeout(() => {
                this.status.classList.remove('show');
            }, 5000);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new TextToSpeech();
});
