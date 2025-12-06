import { useState, useEffect, useRef } from "react";
import { Zap, Users, Loader2, Trophy, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { Link, useSearchParams } from "react-router-dom";
import { useJoinSession } from "@/hooks/useQuizSession";

type GameState = "join" | "waiting" | "playing" | "answered" | "results";

export default function ParticipantView() {
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get("code") || "";
  
  const {
    session,
    quiz,
    participant,
    participants,
    loading,
    error,
    joinSession,
    submitAnswer,
  } = useJoinSession();

  const [gameState, setGameState] = useState<GameState>("join");
  const [name, setName] = useState("");
  const [roomCode, setRoomCode] = useState(initialCode);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(20);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const answerStartTime = useRef<number>(0);

  // Track session status changes
  useEffect(() => {
    if (!session) return;

    if (session.status === "waiting") {
      setGameState("waiting");
    } else if (session.status === "playing") {
      // Check if question changed
      if (session.current_question_index !== currentQuestionIndex) {
        setCurrentQuestionIndex(session.current_question_index);
        setSelectedAnswer(null);
        setIsCorrect(null);
        setTimeLeft(20);
        answerStartTime.current = Date.now();
      }
      if (selectedAnswer === null) {
        setGameState("playing");
      }
    } else if (session.status === "finished") {
      setGameState("results");
    }
  }, [session, currentQuestionIndex, selectedAnswer]);

  // Timer for questions
  useEffect(() => {
    if (gameState !== "playing") return;

    answerStartTime.current = Date.now();
    setTimeLeft(20);
    
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [gameState, currentQuestionIndex]);

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    const success = await joinSession(roomCode, name);
    if (success) {
      setGameState("waiting");
    }
  };

  const handleSelectAnswer = async (index: number) => {
    if (selectedAnswer !== null || !session || !quiz) return;
    
    const timeTaken = Date.now() - answerStartTime.current;
    const currentQuestion = (quiz.questions as any[])[session.current_question_index];
    const correct = index === currentQuestion.correct;
    
    setSelectedAnswer(index);
    setIsCorrect(correct);
    setGameState("answered");
    
    await submitAnswer(session.current_question_index, index, correct, timeTaken);
  };

  const currentQuestion = quiz?.questions?.[session?.current_question_index || 0] as {
    question: string;
    options: string[];
    correct: number;
  } | undefined;

  const optionColors = [
    { bg: "bg-red-500", hover: "hover:bg-red-600", selected: "ring-red-500" },
    { bg: "bg-blue-500", hover: "hover:bg-blue-600", selected: "ring-blue-500" },
    { bg: "bg-yellow-500", hover: "hover:bg-yellow-600", selected: "ring-yellow-500" },
    { bg: "bg-green-500", hover: "hover:bg-green-600", selected: "ring-green-500" },
  ];

  // Calculate rank
  const sortedParticipants = [...participants].sort((a, b) => b.score - a.score);
  const rank = participant
    ? sortedParticipants.findIndex((p) => p.id === participant.id) + 1
    : 0;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border/50 bg-background/80 backdrop-blur-md">
        <div className="container mx-auto p-4 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
              <Zap className="h-4 w-4 text-primary-foreground" />
            </div>
            <span className="text-lg font-bold text-foreground">QuizForge</span>
          </Link>
          <ThemeToggle />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4">
        {/* Join Screen */}
        {gameState === "join" && (
          <Card variant="elevated" className="w-full max-w-md animate-scale-in">
            <CardHeader className="text-center">
              <CardTitle className="text-2xl">Join Quiz</CardTitle>
              <CardDescription>Enter the room code to join</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleJoin} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Your Name</Label>
                  <Input
                    id="name"
                    placeholder="Enter your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="text-center text-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code">Room Code</Label>
                  <Input
                    id="code"
                    placeholder="e.g., ABC123"
                    value={roomCode}
                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                    required
                    className="text-center text-lg font-mono uppercase tracking-widest"
                  />
                </div>

                {error && (
                  <p className="text-sm text-destructive text-center">{error}</p>
                )}

                <Button
                  type="submit"
                  variant="hero"
                  size="xl"
                  className="w-full"
                  disabled={!name || !roomCode || loading}
                >
                  {loading ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <Users className="h-5 w-5" />
                  )}
                  Join Quiz
                </Button>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Waiting Screen */}
        {gameState === "waiting" && (
          <div className="text-center animate-pulse-slow">
            <Loader2 className="h-16 w-16 mx-auto text-primary animate-spin mb-6" />
            <h2 className="text-2xl font-bold text-foreground mb-2">Waiting for host...</h2>
            <p className="text-muted-foreground">
              Get ready, {participant?.name || name}! The quiz will start soon.
            </p>
            <p className="text-sm text-muted-foreground mt-4">
              {participants.length} participant{participants.length !== 1 ? "s" : ""} joined
            </p>
          </div>
        )}

        {/* Playing Screen */}
        {(gameState === "playing" || gameState === "answered") && currentQuestion && (
          <div className="w-full max-w-2xl animate-scale-in">
            {/* Timer */}
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-muted-foreground">
                  Question {(session?.current_question_index || 0) + 1} of {(quiz?.questions as any[])?.length || 0}
                </span>
                <span className="text-lg font-bold text-primary">{timeLeft}s</span>
              </div>
              <Progress value={(timeLeft / 20) * 100} className="h-3" />
            </div>

            {/* Question */}
            <Card variant="elevated" className="mb-6">
              <CardContent className="pt-6">
                <h2 className="text-xl sm:text-2xl font-bold text-foreground text-center">
                  {currentQuestion.question}
                </h2>
              </CardContent>
            </Card>

            {/* Options */}
            <div className="grid gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((option, index) => (
                <button
                  key={index}
                  onClick={() => handleSelectAnswer(index)}
                  disabled={selectedAnswer !== null}
                  className={`
                    p-4 sm:p-6 rounded-2xl text-lg font-bold text-primary-foreground
                    transition-all duration-200 transform
                    ${optionColors[index % 4].bg}
                    ${selectedAnswer === null ? `${optionColors[index % 4].hover} active:scale-95 cursor-pointer` : "opacity-60"}
                    ${selectedAnswer === index ? `ring-4 ${optionColors[index % 4].selected} ring-offset-2 ring-offset-background scale-105 opacity-100` : ""}
                  `}
                >
                  <span className="flex items-center justify-center gap-2">
                    {String.fromCharCode(65 + index)}. {option}
                    {selectedAnswer === index && (
                      isCorrect ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />
                    )}
                  </span>
                </button>
              ))}
            </div>

            {/* Answer feedback */}
            {gameState === "answered" && (
              <div className="mt-6 text-center">
                <p className={`text-lg font-semibold ${isCorrect ? "text-success" : "text-destructive"}`}>
                  {isCorrect ? "Correct! 🎉" : "Incorrect"}
                </p>
                <p className="text-sm text-muted-foreground mt-1">
                  Waiting for next question...
                </p>
              </div>
            )}
          </div>
        )}

        {/* Results Screen */}
        {gameState === "results" && (
          <Card variant="elevated" className="w-full max-w-md text-center animate-scale-in">
            <CardContent className="pt-8 pb-8">
              <div className="mb-6">
                <Trophy className="h-16 w-16 mx-auto text-accent mb-4" />
                <h2 className="text-2xl font-bold text-foreground mb-2">
                  Quiz Complete!
                </h2>
              </div>

              <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 mb-6">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Trophy className="h-5 w-5 text-accent" />
                  <span className="text-sm text-muted-foreground">Your Rank</span>
                </div>
                <p className="text-4xl font-bold text-foreground">#{rank}</p>
                <p className="text-xl font-medium text-primary mt-1">
                  {participant?.score || 0} points
                </p>
              </div>

              <div className="space-y-2 text-left">
                <p className="text-sm font-medium text-muted-foreground mb-2">Final Leaderboard</p>
                {sortedParticipants.slice(0, 5).map((p, index) => (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between p-3 rounded-lg ${
                      p.id === participant?.id
                        ? "bg-primary/10 border border-primary/30"
                        : "bg-secondary/50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className={`w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold ${
                          index === 0
                            ? "bg-yellow-500 text-yellow-950"
                            : index === 1
                            ? "bg-gray-300 text-gray-800"
                            : index === 2
                            ? "bg-amber-600 text-amber-950"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {index + 1}
                      </span>
                      <span className="font-medium text-foreground">{p.name}</span>
                    </div>
                    <span className="font-bold text-primary">{p.score}</span>
                  </div>
                ))}
              </div>

              <Button variant="outline" className="mt-6 w-full" asChild>
                <Link to="/join">Join Another Quiz</Link>
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
