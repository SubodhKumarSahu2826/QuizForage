import { useState, useEffect } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { QRCodeSVG } from "qrcode.react";
import {
  PlayCircle,
  Copy,
  Users,
  Trophy,
  ChevronRight,
  StopCircle,
  Timer,
  ExternalLink,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useQuizzes, useHostSession } from "@/hooks/useQuizSession";
import { useNavigate } from "react-router-dom";

export default function HostSession() {
  const { user, profile, isLoading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { quizzes, loading: quizzesLoading } = useQuizzes(user?.id);
  const {
    session,
    quiz,
    participants,
    loading: sessionLoading,
    createSession,
    startQuiz,
    nextQuestion,
    endSession,
  } = useHostSession(user?.id);
  
  const [selectedQuizId, setSelectedQuizId] = useState<string>("");
  const [timeLeft, setTimeLeft] = useState(20);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const { toast } = useToast();

  // Redirect if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/login");
    }
  }, [user, authLoading, navigate]);

  // Timer for questions
  useEffect(() => {
    if (session?.status !== "playing") return;
    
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
  }, [session?.status, session?.current_question_index]);

  const roomCode = session?.room_code || "";
  const joinUrl = `${window.location.origin}/join?code=${roomCode}`;

  const handleCopyCode = () => {
    navigator.clipboard.writeText(roomCode);
    toast({ title: "Room code copied!", description: roomCode });
  };

  const handleCopyUrl = () => {
    navigator.clipboard.writeText(joinUrl);
    toast({ title: "Join URL copied!", description: joinUrl });
  };

  const handleStartSession = async () => {
    if (!selectedQuizId) return;
    const newSession = await createSession(selectedQuizId);
    if (newSession) {
      toast({ title: "Session created!", description: "Share the room code with participants." });
    }
  };

  const handleStartQuiz = async () => {
    await startQuiz();
    toast({ title: "Quiz started!", description: "Good luck to all participants!" });
  };

  const handleNextQuestion = async () => {
    await nextQuestion();
    if (quiz && session && session.current_question_index + 1 >= (quiz.questions as any[]).length) {
      toast({ title: "Quiz finished!", description: "Final results are ready." });
    }
  };

  const handleEndSession = async () => {
    await endSession();
    toast({ title: "Session ended", description: "Final results have been saved." });
  };

  const currentQuestion = quiz?.questions?.[session?.current_question_index || 0] as {
    question: string;
    options: string[];
    correct: number;
  } | undefined;

  if (authLoading || quizzesLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar isLoggedIn={!!user} userRole={profile?.role as "educator" | "learner"} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground">Host Live Session</h1>
            <p className="text-muted-foreground mt-2">
              Start a quiz session and invite participants
            </p>
          </div>

          {!session ? (
            /* Pre-session Setup */
            <div className="grid gap-6 lg:grid-cols-2">
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle>Select Quiz</CardTitle>
                  <CardDescription>Choose a quiz to host</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {quizzes.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-muted-foreground mb-4">No quizzes yet. Create one first!</p>
                      <Button variant="outline" onClick={() => navigate("/ai-generator")}>
                        Create Quiz
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Select value={selectedQuizId} onValueChange={setSelectedQuizId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select a quiz..." />
                        </SelectTrigger>
                        <SelectContent>
                          {quizzes.map((quiz) => (
                            <SelectItem key={quiz.id} value={quiz.id}>
                              {quiz.title} ({(quiz.questions as any[]).length} questions)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Button
                        variant="hero"
                        size="lg"
                        className="w-full"
                        disabled={!selectedQuizId || sessionLoading}
                        onClick={handleStartSession}
                      >
                        {sessionLoading ? (
                          <Loader2 className="h-5 w-5 animate-spin" />
                        ) : (
                          <PlayCircle className="h-5 w-5" />
                        )}
                        Create Session
                      </Button>
                    </>
                  )}
                </CardContent>
              </Card>

              <Card variant="glass">
                <CardHeader>
                  <CardTitle>Session Preview</CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedQuizId ? (
                    <div className="space-y-4">
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <p className="text-sm text-muted-foreground">Quiz Name</p>
                        <p className="font-semibold text-foreground">
                          {quizzes.find((q) => q.id === selectedQuizId)?.title}
                        </p>
                      </div>
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20">
                        <p className="text-sm text-muted-foreground">Questions</p>
                        <p className="font-semibold text-foreground">
                          {(quizzes.find((q) => q.id === selectedQuizId)?.questions as any[])?.length || 0}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8 text-muted-foreground">
                      Select a quiz to see preview
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          ) : session.status === "waiting" ? (
            /* Waiting for participants */
            <div className="space-y-6">
              <Card variant="glass" className="border-primary/30">
                <CardContent className="py-6">
                  <div className="text-center space-y-6">
                    <div>
                      <p className="text-sm text-muted-foreground mb-2">Room Code</p>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-4xl font-bold text-primary font-mono tracking-widest">
                          {roomCode}
                        </span>
                        <Button variant="ghost" size="icon" onClick={handleCopyCode}>
                          <Copy className="h-5 w-5" />
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-center justify-center gap-4">
                      <div className="text-sm">
                        <span className="text-muted-foreground">Join at: </span>
                        <span className="font-mono text-foreground">{window.location.origin}/join</span>
                      </div>
                      <Button variant="ghost" size="icon-sm" onClick={handleCopyUrl}>
                        <ExternalLink className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="p-3 bg-white rounded-xl inline-block mx-auto">
                      <QRCodeSVG
                        value={joinUrl}
                        size={120}
                        level="M"
                        includeMargin={false}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Scan to join instantly
                    </p>

                    <div className="flex items-center justify-center gap-2 text-lg">
                      <Users className="h-5 w-5 text-primary" />
                      <span className="font-semibold">{participants.length}</span>
                      <span className="text-muted-foreground">participants joined</span>
                    </div>

                    {participants.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-2">
                        {participants.map((p) => (
                          <Badge key={p.id} variant="secondary">
                            {p.name}
                          </Badge>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-4 justify-center">
                      <Button
                        variant="hero"
                        size="lg"
                        disabled={participants.length === 0}
                        onClick={handleStartQuiz}
                      >
                        <PlayCircle className="h-5 w-5" />
                        Start Quiz
                      </Button>
                      <Button variant="outline" onClick={handleEndSession}>
                        Cancel
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            /* Active Session */
            <div className="space-y-6">
              {/* Session Info Bar */}
              <Card variant="glass" className="border-primary/30">
                <CardContent className="py-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-6">
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Room Code</p>
                        <span className="text-xl font-bold text-primary font-mono">
                          {roomCode}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-primary">
                        <Users className="h-4 w-4" />
                        <span className="font-bold">{participants.length}</span>
                      </div>
                    </div>

                    <Button variant="destructive" onClick={handleEndSession}>
                      <StopCircle className="h-4 w-4" />
                      End Session
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {session.status === "finished" ? (
                /* Final Results */
                <Card variant="elevated">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Trophy className="h-6 w-6 text-accent" />
                      Final Results
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {participants
                        .sort((a, b) => b.score - a.score)
                        .map((p, index) => (
                          <div
                            key={p.id}
                            className={`flex items-center justify-between p-4 rounded-xl ${
                              index < 3
                                ? "bg-primary/10 border border-primary/20"
                                : "bg-secondary/50"
                            }`}
                          >
                            <div className="flex items-center gap-4">
                              <span
                                className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-bold ${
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
                              <span className="font-semibold text-foreground text-lg">{p.name}</span>
                            </div>
                            <span className="font-bold text-primary text-xl">{p.score} pts</span>
                          </div>
                        ))}
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <div className="grid gap-6 lg:grid-cols-3">
                  {/* Question Display */}
                  <div className="lg:col-span-2">
                    <Card variant="elevated" className="h-full">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <Badge variant="secondary">
                            Question {(session?.current_question_index || 0) + 1} of {(quiz?.questions as any[])?.length || 0}
                          </Badge>
                          <div className="flex items-center gap-2 text-primary">
                            <Timer className="h-4 w-4" />
                            <span className="font-bold">{timeLeft}s</span>
                          </div>
                        </div>
                        <Progress
                          value={(timeLeft / 20) * 100}
                          className="h-2 mt-2"
                        />
                      </CardHeader>
                      <CardContent className="pt-4">
                        <h2 className="text-2xl font-bold text-foreground mb-6">
                          {currentQuestion?.question}
                        </h2>

                        <div className="grid gap-3 sm:grid-cols-2">
                          {currentQuestion?.options.map((option, index) => {
                            const colors = [
                              "bg-red-500/10 border-red-500/30",
                              "bg-blue-500/10 border-blue-500/30",
                              "bg-yellow-500/10 border-yellow-500/30",
                              "bg-green-500/10 border-green-500/30",
                            ];
                            return (
                              <div
                                key={index}
                                className={`p-4 rounded-xl border-2 transition-all ${colors[index % 4]}`}
                              >
                                <span className="text-lg font-medium text-foreground">
                                  {String.fromCharCode(65 + index)}. {option}
                                </span>
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-end mt-6">
                          <Button variant="hero" size="lg" onClick={handleNextQuestion}>
                            {(session?.current_question_index || 0) + 1 >= ((quiz?.questions as any[])?.length || 0)
                              ? "Finish Quiz"
                              : "Next Question"}
                            <ChevronRight className="h-5 w-5" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Participants & Leaderboard */}
                  <div className="space-y-4">
                    <Card variant="elevated">
                      <CardHeader className="pb-2">
                        <div className="flex items-center justify-between">
                          <CardTitle className="text-base">Participants</CardTitle>
                          <div className="flex items-center gap-2 text-primary">
                            <Users className="h-4 w-4" />
                            <span className="font-bold">{participants.length}</span>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <Button
                          variant={showLeaderboard ? "default" : "outline"}
                          className="w-full"
                          onClick={() => setShowLeaderboard(!showLeaderboard)}
                        >
                          <Trophy className="h-4 w-4" />
                          {showLeaderboard ? "Hide Leaderboard" : "Show Leaderboard"}
                        </Button>
                      </CardContent>
                    </Card>

                    {showLeaderboard && (
                      <Card variant="elevated" className="animate-scale-in">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base flex items-center gap-2">
                            <Trophy className="h-4 w-4 text-accent" />
                            Leaderboard
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            {participants
                              .sort((a, b) => b.score - a.score)
                              .map((p, index) => (
                                <div
                                  key={p.id}
                                  className={`flex items-center justify-between p-3 rounded-lg ${
                                    index < 3
                                      ? "bg-primary/5 border border-primary/20"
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
                        </CardContent>
                      </Card>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
