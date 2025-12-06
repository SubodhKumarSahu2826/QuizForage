import { useState, useRef } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { FileText, Upload, Lightbulb, Sparkles, Loader2, Check, X, Save, Edit2, Trash2, FileUp, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useQuizzes } from "@/hooks/useQuizSession";
import { useNavigate } from "react-router-dom";
import { Progress } from "@/components/ui/progress";

interface Question {
  id: number;
  question: string;
  options: string[];
  correct: number;
}

export default function AIGenerator() {
  const [tab, setTab] = useState("text");
  const [isGenerating, setIsGenerating] = useState(false);
  const [isParsing, setIsParsing] = useState(false);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [numQuestions, setNumQuestions] = useState("10");
  const [difficulty, setDifficulty] = useState("medium");
  const [questionType, setQuestionType] = useState("mcq");
  const [textContent, setTextContent] = useState("");
  const [topicContent, setTopicContent] = useState("");
  const [pdfContent, setPdfContent] = useState("");
  const [pdfFileName, setPdfFileName] = useState("");
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [quizTitle, setQuizTitle] = useState("");
  const [quizDescription, setQuizDescription] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [parseProgress, setParseProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const { user, profile } = useAuth();
  const { saveQuiz } = useQuizzes(user?.id);
  const navigate = useNavigate();

  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast({
        title: "Invalid file type",
        description: "Please upload a PDF file",
        variant: "destructive",
      });
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Maximum file size is 10MB",
        variant: "destructive",
      });
      return;
    }

    setIsParsing(true);
    setParseProgress(20);
    setPdfFileName(file.name);

    try {
      const formData = new FormData();
      formData.append("file", file);

      setParseProgress(50);

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/parse-pdf`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
          },
          body: formData,
        }
      );

      setParseProgress(80);

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to parse PDF");
      }

      setPdfContent(data.text);
      setParseProgress(100);

      toast({
        title: "PDF processed!",
        description: `Extracted ${data.text.length} characters from ${file.name}`,
      });
    } catch (error: any) {
      console.error("Error parsing PDF:", error);
      toast({
        title: "PDF parsing failed",
        description: error.message || "Could not extract text from PDF. Try copying text manually.",
        variant: "destructive",
      });
      setPdfFileName("");
      setPdfContent("");
    } finally {
      setIsParsing(false);
      setParseProgress(0);
    }
  };

  const handleGenerate = async () => {
    let content = "";
    
    if (tab === "text") {
      content = textContent;
    } else if (tab === "topic") {
      content = topicContent;
    } else if (tab === "pdf") {
      content = pdfContent;
    }
    
    if (!content.trim()) {
      toast({
        title: "Content required",
        description: tab === "topic" 
          ? "Please enter a topic" 
          : tab === "pdf" 
            ? "Please upload a PDF first"
            : "Please enter some text content",
        variant: "destructive",
      });
      return;
    }

    setIsGenerating(true);
    
    try {
      const { data, error } = await supabase.functions.invoke("generate-quiz", {
        body: {
          content,
          source: tab === "pdf" ? "text" : tab,
          numQuestions: parseInt(numQuestions),
          difficulty,
          questionType,
        },
      });

      if (error) {
        throw error;
      }

      if (data.error) {
        throw new Error(data.error);
      }

      // Add IDs to questions
      const questionsWithIds = data.questions.map((q: any, index: number) => ({
        ...q,
        id: index + 1,
      }));

      setQuestions(questionsWithIds);
      
      // Set default title based on source
      if (tab === "topic") {
        setQuizTitle(`${topicContent} Quiz`);
      } else if (tab === "pdf" && pdfFileName) {
        setQuizTitle(`Quiz from ${pdfFileName.replace(".pdf", "")}`);
      } else {
        setQuizTitle(`Quiz - ${new Date().toLocaleDateString()}`);
      }
      
      toast({
        title: "Quiz Generated!",
        description: `${questionsWithIds.length} questions created successfully.`,
      });
    } catch (error: any) {
      console.error("Error generating quiz:", error);
      toast({
        title: "Generation failed",
        description: error.message || "Failed to generate quiz. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteQuestion = (id: number) => {
    setQuestions(questions.filter((q) => q.id !== id));
    toast({
      title: "Question deleted",
      description: "The question has been removed from your quiz.",
    });
  };

  const handleSaveQuiz = async () => {
    if (!quizTitle.trim()) {
      toast({
        title: "Title required",
        description: "Please enter a title for your quiz.",
        variant: "destructive",
      });
      return;
    }

    setIsSaving(true);
    
    // Remove the id property from questions before saving
    const questionsToSave = questions.map(({ id, ...rest }) => rest);
    
    const saved = await saveQuiz(quizTitle, quizDescription, questionsToSave as any);
    
    setIsSaving(false);
    
    if (saved) {
      setShowSaveDialog(false);
      toast({
        title: "Quiz Saved!",
        description: "Your quiz has been saved. You can now host it!",
      });
      
      // Clear the form
      setQuestions([]);
      setTextContent("");
      setTopicContent("");
      setPdfContent("");
      setPdfFileName("");
      setQuizTitle("");
      setQuizDescription("");
      
      // Navigate to dashboard
      navigate("/dashboard");
    }
  };

  const clearPdf = () => {
    setPdfContent("");
    setPdfFileName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navbar isLoggedIn={!!user} userRole={profile?.role as "educator" | "learner"} />

      <main className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground flex items-center gap-3">
              <Sparkles className="h-8 w-8 text-primary" />
              AI Quiz Generator
            </h1>
            <p className="text-muted-foreground mt-2">
              Transform any content into engaging quizzes with AI
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            {/* Input Section */}
            <div className="lg:col-span-3">
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle>Source Content</CardTitle>
                  <CardDescription>Choose how to provide your content</CardDescription>
                </CardHeader>
                <CardContent>
                  <Tabs value={tab} onValueChange={setTab}>
                    <TabsList className="grid w-full grid-cols-3 mb-6">
                      <TabsTrigger value="text" className="gap-2">
                        <FileText className="h-4 w-4" />
                        <span className="hidden sm:inline">From Text</span>
                      </TabsTrigger>
                      <TabsTrigger value="pdf" className="gap-2">
                        <Upload className="h-4 w-4" />
                        <span className="hidden sm:inline">From PDF</span>
                      </TabsTrigger>
                      <TabsTrigger value="topic" className="gap-2">
                        <Lightbulb className="h-4 w-4" />
                        <span className="hidden sm:inline">From Topic</span>
                      </TabsTrigger>
                    </TabsList>

                    <TabsContent value="text" className="space-y-4">
                      <div>
                        <Label htmlFor="text-content">Paste your text content</Label>
                        <Textarea
                          id="text-content"
                          placeholder="Paste your article, notes, or any text content here. The AI will generate questions based on this material..."
                          className="mt-2 min-h-[200px] resize-none"
                          value={textContent}
                          onChange={(e) => setTextContent(e.target.value)}
                        />
                      </div>
                    </TabsContent>

                    <TabsContent value="pdf" className="space-y-4">
                      {!pdfContent ? (
                        <div 
                          className="border-2 border-dashed border-border rounded-xl p-8 text-center hover:border-primary/50 transition-colors cursor-pointer"
                          onClick={() => fileInputRef.current?.click()}
                        >
                          {isParsing ? (
                            <>
                              <Loader2 className="h-10 w-10 mx-auto text-primary mb-4 animate-spin" />
                              <p className="text-foreground font-medium">
                                Processing PDF...
                              </p>
                              <Progress value={parseProgress} className="mt-4 max-w-xs mx-auto" />
                              <p className="text-sm text-muted-foreground mt-2">
                                Extracting text from {pdfFileName}
                              </p>
                            </>
                          ) : (
                            <>
                              <FileUp className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
                              <p className="text-foreground font-medium">
                                Drop your PDF here or click to upload
                              </p>
                              <p className="text-sm text-muted-foreground mt-1">
                                Maximum file size: 10MB
                              </p>
                              <Button variant="outline" className="mt-4">
                                Choose File
                              </Button>
                            </>
                          )}
                          <Input 
                            ref={fileInputRef}
                            type="file" 
                            accept=".pdf" 
                            className="hidden" 
                            onChange={handlePdfUpload}
                          />
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-4 rounded-xl bg-success/10 border border-success/30">
                            <div className="flex items-center gap-3">
                              <Check className="h-5 w-5 text-success" />
                              <div>
                                <p className="font-medium text-foreground">{pdfFileName}</p>
                                <p className="text-sm text-muted-foreground">
                                  {pdfContent.length.toLocaleString()} characters extracted
                                </p>
                              </div>
                            </div>
                            <Button variant="ghost" size="sm" onClick={clearPdf}>
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                          <div>
                            <Label>Extracted Text Preview</Label>
                            <Textarea
                              className="mt-2 min-h-[150px] resize-none text-sm"
                              value={pdfContent.substring(0, 1000) + (pdfContent.length > 1000 ? "..." : "")}
                              readOnly
                            />
                          </div>
                        </div>
                      )}
                    </TabsContent>

                    <TabsContent value="topic" className="space-y-4">
                      <div>
                        <Label htmlFor="topic">Enter a topic</Label>
                        <Input
                          id="topic"
                          placeholder="e.g., World War II, Photosynthesis, Machine Learning..."
                          className="mt-2"
                          value={topicContent}
                          onChange={(e) => setTopicContent(e.target.value)}
                        />
                        <p className="text-sm text-muted-foreground mt-2">
                          The AI will generate questions about this topic using its knowledge base
                        </p>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            </div>

            {/* Options Panel */}
            <div className="lg:col-span-2">
              <Card variant="elevated">
                <CardHeader>
                  <CardTitle>Quiz Options</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="num-questions">Number of Questions</Label>
                    <Select value={numQuestions} onValueChange={setNumQuestions}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 questions</SelectItem>
                        <SelectItem value="10">10 questions</SelectItem>
                        <SelectItem value="15">15 questions</SelectItem>
                        <SelectItem value="20">20 questions</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="difficulty">Difficulty</Label>
                    <Select value={difficulty} onValueChange={setDifficulty}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="easy">Easy</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="hard">Hard</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="type">Question Type</Label>
                    <Select value={questionType} onValueChange={setQuestionType}>
                      <SelectTrigger className="mt-2">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="mcq">Multiple Choice</SelectItem>
                        <SelectItem value="tf">True / False</SelectItem>
                        <SelectItem value="mixed">Mixed</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    variant="hero"
                    size="lg"
                    className="w-full mt-4"
                    onClick={handleGenerate}
                    disabled={isGenerating || isParsing}
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="h-5 w-5 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-5 w-5" />
                        Generate Quiz
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* Generated Questions Preview */}
          {questions.length > 0 && (
            <Card variant="elevated" className="mt-6 animate-slide-up">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Generated Questions</CardTitle>
                  <CardDescription>{questions.length} questions ready for review</CardDescription>
                </div>
                <Button variant="accent" onClick={() => setShowSaveDialog(true)}>
                  <Save className="h-4 w-4" />
                  Save Quiz
                </Button>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {questions.map((q, index) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-border bg-secondary/20 animate-slide-in"
                      style={{ animationDelay: `${index * 100}ms` }}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded">
                              Q{index + 1}
                            </span>
                            <h4 className="font-medium text-foreground">{q.question}</h4>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {q.options.map((opt, optIndex) => (
                              <div
                                key={optIndex}
                                className={`flex items-center gap-2 p-2 rounded-lg text-sm ${
                                  optIndex === q.correct
                                    ? "bg-success/10 text-success border border-success/30"
                                    : "bg-card border border-border"
                                }`}
                              >
                                {optIndex === q.correct ? (
                                  <Check className="h-4 w-4 flex-shrink-0" />
                                ) : (
                                  <X className="h-4 w-4 flex-shrink-0 text-muted-foreground" />
                                )}
                                {opt}
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon-sm">
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => handleDeleteQuestion(q.id)}
                          >
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Save Quiz Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Save Quiz</DialogTitle>
            <DialogDescription>
              Give your quiz a name and optional description
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="quiz-title">Quiz Title</Label>
              <Input
                id="quiz-title"
                placeholder="Enter quiz title..."
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quiz-description">Description (optional)</Label>
              <Textarea
                id="quiz-description"
                placeholder="Add a description..."
                value={quizDescription}
                onChange={(e) => setQuizDescription(e.target.value)}
                className="resize-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowSaveDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleSaveQuiz} disabled={isSaving}>
              {isSaving ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save Quiz
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
