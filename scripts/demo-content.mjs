// Fictional demo materials and assessments, keyed by course code.
// material: [topic, title, notes, url]
// results: picked option for each question, by student (null = not answered)
// question: [topic, difficulty, text, [options], index of the correct option, explanation]

export const demoContent = {
  CS101: {
    materials: [
      ["Data types", "Python data types at a glance",
        "Python works out a value's type for you.\n\nint: whole numbers such as 7\nfloat: decimals such as 7.5\nstr: text in quotes\nbool: True or False\n\nUse type(x) to check a type. Convert with int(), float() and str(). input() always returns a str, so convert it before doing maths.\n\nThe / operator always gives a float (7 / 2 is 3.5). The // operator rounds down (7 // 2 is 3).",
        "https://docs.python.org/3/library/stdtypes.html"],
      ["Loops", "for and while loops",
        "Use a for loop to go through a sequence, and a while loop to repeat until a condition becomes false.\n\nrange(5) gives 0, 1, 2, 3, 4. The end value is not included.\n\nbreak leaves the loop. continue skips to the next round.\n\nA while loop whose condition never becomes false runs forever, so make sure something inside it changes the condition.",
        ""],
      ["Functions", "Writing functions",
        "Define a function with def and send a value back with return. A function without return gives None.\n\nParameters can have default values: def greet(name, greeting='Hello').\n\nA variable created inside a function is local, so code outside cannot see it.",
        "https://docs.python.org/3/tutorial/controlflow.html#defining-functions"],
    ],
    assessments: [
      {
        title: "Python Basics Quiz",
        released: true,
        results: {
          student: [1, 2, 0, 0, 1, 1],
          saikiran: [1, 2, 1, 3, 1, 0],
          anusha: [1, 0, 1, 3, 1, 3],
          harsha: [0, 2, 0, 3, 0, null],
          sowmya: [1, 2, 1, 3, 1, 1],
        },
        instructions: "Answer every question. Each question has one correct option.",
        duration: 15,
        passMarks: 3,
        published: true,
        questions: [
          ["Data types", "easy", "What does type(3.0) return?", ["<class 'int'>", "<class 'float'>", "<class 'str'>", "<class 'number'>"], 1, "A number with a decimal point is a float, even when the decimal part is zero."],
          ["Data types", "medium", "What is the value of 7 // 2?", ["3.5", "4", "3", "1"], 2, "// divides and rounds down, so the result is 3."],
          ["Loops", "easy", "How many times does the body of 'for i in range(4):' run?", ["3", "4", "5", "It never stops"], 1, "range(4) gives 0, 1, 2 and 3."],
          ["Loops", "medium", "Which statement ends a loop immediately?", ["continue", "pass", "stop", "break"], 3, "break leaves the loop. continue only skips to the next round."],
          ["Functions", "easy", "What does a function return if it has no return statement?", ["0", "None", "False", "An empty string"], 1, "Python returns None by default."],
          ["Functions", "medium", "Given def f(a, b=2): return a * b, what is f(3)?", ["6", "5", "3", "An error"], 0, "b uses its default value 2, so the result is 3 * 2."],
        ],
      },
      {
        title: "Functions Practice",
        instructions: "",
        duration: 10,
        passMarks: 1,
        published: false,
        questions: [
          ["Functions", "medium", "Which keyword is used to define a function in Python?", ["function", "def", "func", "define"], 1, "Functions start with def."],
        ],
      },
      {
        title: "Loops and Functions Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 10,
        passMarks: 2,
        published: true,
        results: { saikiran: [2, 1, 3, 0] },
        questions: [
          ["Loops", "easy", "What is the last value produced by range(1, 6)?", ["1", "4", "5", "6"], 2, "The end value, 6, is not included."],
          ["Loops", "medium", "What does continue do inside a loop?", ["Ends the loop", "Skips to the next round", "Restarts the loop", "Pauses the loop"], 1, "continue skips the rest of the current round."],
          ["Functions", "easy", "Where can a variable created inside a function be used?", ["Anywhere in the file", "In every function", "In other files", "Only inside that function"], 3, "It is local to the function."],
          ["Functions", "medium", "Which call is valid for def add(a, b=1)?", ["add(5)", "add()", "add(b=2)", "add(1, 2, 3)"], 0, "a is required, and b has a default value."],
        ],
      },
    ],
  },
  CS201: {
    materials: [
      ["SQL queries", "Filtering and grouping",
        "WHERE filters rows before grouping. HAVING filters groups after grouping.\n\nCOUNT(*) counts every row. COUNT(column) ignores NULL values.\n\nEvery selected column must either be in GROUP BY or be inside an aggregate such as SUM or AVG.",
        "https://www.postgresql.org/docs/current/tutorial-agg.html"],
      ["Joins", "Inner and outer joins",
        "INNER JOIN keeps only rows that match in both tables.\n\nLEFT JOIN keeps every row of the left table and fills the right side with NULL when nothing matches. It is the usual way to find records with no match, such as students without results.",
        "https://www.postgresql.org/docs/current/tutorial-join.html"],
      ["Normalisation", "First to third normal form",
        "1NF: each cell holds a single value.\n2NF: 1NF, and every non-key column depends on the whole primary key.\n3NF: 2NF, and non-key columns do not depend on other non-key columns.\n\nNormalising removes repeated data, so a fact is updated in one place only.",
        ""],
    ],
    assessments: [
      {
        title: "SQL and Design Check",
        released: true,
        results: {
          student: [1, 1, 2, 0, 0, 1],
          saikiran: [1, 1, 2, 3, 1, 1],
          anusha: [0, 0, 2, 0, 1, 2],
          harika: [1, 1, 0, 3, 1, 2],
        },
        instructions: "Answer every question. Each question has one correct option.",
        duration: 20,
        passMarks: 3,
        published: true,
        questions: [
          ["SQL queries", "easy", "Which clause filters rows before they are grouped?", ["HAVING", "WHERE", "ORDER BY", "GROUP BY"], 1, "WHERE runs before GROUP BY, and HAVING runs after it."],
          ["SQL queries", "medium", "What does COUNT(email) count?", ["All rows", "Rows where email is not NULL", "Different emails", "Rows where email is NULL"], 1, "COUNT(column) ignores NULL values."],
          ["Joins", "easy", "Which join keeps every row of the left table?", ["INNER JOIN", "RIGHT JOIN", "LEFT JOIN", "NATURAL JOIN"], 2, "LEFT JOIN keeps all left rows, matched or not."],
          ["Joins", "medium", "What appears in the right table's columns when a LEFT JOIN finds no match?", ["0", "An empty string", "The row is dropped", "NULL"], 3, "Missing matches are filled with NULL."],
          ["Normalisation", "easy", "What does first normal form require?", ["A foreign key in every table", "A single value in each cell", "At most ten columns", "No NULL values"], 1, "1NF means each cell holds one value."],
          ["Normalisation", "hard", "A table keyed by student_id stores city and city_pincode, and city_pincode depends on city. Which form does it break?", ["1NF", "2NF", "3NF", "None"], 2, "A non-key column depends on another non-key column, which 3NF does not allow."],
        ],
      },
      {
        title: "Joins and Queries Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 10,
        passMarks: 2,
        published: true,
        questions: [
          ["Joins", "easy", "Which join returns only rows that match in both tables?", ["LEFT JOIN", "INNER JOIN", "FULL JOIN", "CROSS JOIN"], 1, "INNER JOIN drops rows without a match."],
          ["Joins", "medium", "You need all students, including those without results. Which query fits?", ["students INNER JOIN results", "results LEFT JOIN students", "students LEFT JOIN results", "students CROSS JOIN results"], 2, "Put the table whose rows must all be kept on the left."],
          ["SQL queries", "easy", "Which clause sorts the result?", ["GROUP BY", "SORT BY", "HAVING", "ORDER BY"], 3, "ORDER BY sorts the final rows."],
          ["SQL queries", "medium", "Which clause can filter on COUNT(*) > 5?", ["HAVING", "WHERE", "FROM", "SELECT"], 0, "HAVING filters groups after counting."],
        ],
      },
    ],
  },
  CS202: {
    materials: [
      ["OSI model", "The seven layers",
        "From bottom to top: physical, data link, network, transport, session, presentation, application.\n\nRouters work at the network layer. Switches mainly work at the data link layer. TCP and UDP belong to the transport layer.",
        ""],
      ["IP addressing", "IPv4 addresses and subnets",
        "An IPv4 address has 32 bits, written as four numbers from 0 to 255.\n\nIn 192.168.1.0/24, the first 24 bits identify the network. That leaves 8 bits, or 256 addresses, of which 254 can be given to devices.",
        ""],
    ],
    assessments: [
      {
        title: "Networking Fundamentals",
        results: { harsha: [2, 0, 1, 0], sowmya: [1, 0, 0, 2] },
        instructions: "Answer every question. Each question has one correct option.",
        duration: 15,
        passMarks: 2,
        published: true,
        questions: [
          ["OSI model", "easy", "At which OSI layer do routers mainly work?", ["Physical", "Data link", "Network", "Session"], 2, "Routers forward packets using network-layer addresses."],
          ["OSI model", "medium", "Which layer do TCP and UDP belong to?", ["Transport", "Network", "Session", "Application"], 0, "Both are transport-layer protocols."],
          ["IP addressing", "easy", "How many bits are in an IPv4 address?", ["16", "32", "64", "128"], 1, "IPv4 uses 32 bits. IPv6 uses 128."],
          ["IP addressing", "medium", "How many addresses can be given to devices in a /24 network?", ["256", "255", "254", "24"], 2, "Two of the 256 addresses are reserved for the network and broadcast."],
        ],
      },
    ],
  },
  CS104: {
    materials: [
      ["Arrays and lists", "Arrays and linked lists",
        "An array keeps its items side by side in memory, so reading any item by its index is immediate. Inserting at the front is slow, because every other item has to move.\n\nA linked list keeps items in separate nodes, each pointing to the next. Inserting at the front is immediate, but finding the tenth item means walking through nine others.",
        ""],
      ["Stacks and queues", "Stacks and queues",
        "A stack is last in, first out, like a pile of plates. Undo in an editor uses one.\n\nA queue is first in, first out, like people waiting in line. Print jobs use one.",
        ""],
      ["Trees", "Binary search trees",
        "In a binary search tree, everything in the left subtree is smaller than the node, and everything in the right subtree is larger.\n\nSearching a balanced tree of n items takes about log n steps, because each step rules out half of what is left.",
        ""],
    ],
    assessments: [
      {
        title: "Data Structures Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 15,
        passMarks: 2,
        published: true,
        questions: [
          ["Arrays and lists", "easy", "Which operation is immediate in an array?", ["Inserting at the front", "Reading an item by its index", "Searching unsorted items", "Deleting the first item"], 1, "The position is worked out directly from the index."],
          ["Stacks and queues", "easy", "Which order does a stack follow?", ["First in, first out", "Smallest first", "Last in, first out", "Random"], 2, "The item added last is removed first."],
          ["Stacks and queues", "medium", "Which structure suits a printer handling jobs in arrival order?", ["Queue", "Stack", "Tree", "Array of pointers"], 0, "A queue serves the earliest arrival first."],
          ["Trees", "medium", "Where are values smaller than a node kept in a binary search tree?", ["In the right subtree", "At the root", "In any leaf", "In the left subtree"], 3, "Smaller values go left and larger values go right."],
        ],
      },
    ],
  },
  CS301: {
    materials: [
      ["HTML", "Page structure with HTML",
        "HTML describes what each part of a page is. Use h1 to h6 for headings, p for paragraphs, a for links and button for actions.\n\nChoosing the right element matters: screen readers and keyboards understand a button, but not a div that only looks like one.",
        "https://developer.mozilla.org/en-US/docs/Web/HTML"],
      ["CSS", "Layout with flexbox and grid",
        "Flexbox arranges items along one line, either a row or a column. Grid arranges items in rows and columns together.\n\nPadding is the space inside an element's border. Margin is the space outside it.",
        "https://developer.mozilla.org/en-US/docs/Web/CSS"],
      ["JavaScript", "Variables and comparison",
        "Use const for values that are not reassigned and let for those that are.\n\n=== compares both value and type, so 1 === '1' is false. == converts types first, which causes surprises, so prefer ===.",
        "https://developer.mozilla.org/en-US/docs/Web/JavaScript"],
    ],
    assessments: [
      {
        title: "Web Basics Quiz",
        released: true,
        results: { student: [2, 1, 0, 1, 3, 0], anusha: [2, 0, 0, 2, 3, 1], harika: [2, 1, 1, 1, 3, 0] },
        instructions: "Answer every question. Each question has one correct option.",
        duration: 15,
        passMarks: 3,
        published: true,
        questions: [
          ["HTML", "easy", "Which element creates a link?", ["<link>", "<href>", "<a>", "<url>"], 2, "The a element, with an href attribute, creates a link."],
          ["HTML", "medium", "Why use <button> instead of a clickable <div>?", ["It loads faster", "Keyboards and screen readers support it", "It is always blue", "It works without CSS"], 1, "A button can be focused and pressed with the keyboard by default."],
          ["CSS", "easy", "Which property adds space inside an element's border?", ["margin", "padding", "gap", "outline"], 1, "Padding is inside the border and margin is outside."],
          ["CSS", "medium", "Which layout handles rows and columns together?", ["Float", "Inline", "Grid", "Position"], 2, "Grid is two-dimensional, while flexbox follows one line."],
          ["JavaScript", "easy", "Which keyword declares a value that is not reassigned?", ["var", "let", "static", "const"], 3, "const prevents reassignment."],
          ["JavaScript", "medium", "What is the result of 1 === '1'?", ["false", "true", "undefined", "An error"], 0, "=== also compares types, and a number is not a string."],
        ],
      },
    ],
  },
  CS302: {
    materials: [
      ["Processes", "Processes and scheduling",
        "A process is a running program with its own memory. Threads inside one process share that memory.\n\nRound robin scheduling gives each process a short time slice in turn, so none waits for too long.",
        ""],
      ["Deadlocks", "The four deadlock conditions",
        "A deadlock needs all four of these at once: mutual exclusion, hold and wait, no preemption and circular wait.\n\nPreventing any one of them prevents deadlock. A common way is to always take locks in the same order, which rules out circular wait.",
        ""],
    ],
    assessments: [
      {
        title: "Operating Systems Quiz",
        released: true,
        results: { saikiran: [1, 2, 0, 3], harsha: [1, 0, 2, 3] },
        instructions: "Answer every question. Each question has one correct option.",
        duration: 12,
        passMarks: 2,
        published: true,
        questions: [
          ["Processes", "easy", "What do threads of the same process share?", ["Nothing", "Memory", "Their stack", "The same thread ID"], 1, "Threads share the process's memory, but each has its own stack."],
          ["Processes", "medium", "What does round robin scheduling give each process?", ["Its own processor", "The highest priority", "A short time slice in turn", "Unlimited time"], 2, "Each process runs for one slice and then goes to the back of the queue."],
          ["Deadlocks", "medium", "Taking locks in one fixed order prevents which condition?", ["Circular wait", "Mutual exclusion", "Preemption", "Starvation"], 0, "If everyone follows one order, a circle of waiting cannot form."],
          ["Deadlocks", "easy", "How many deadlock conditions must hold at the same time?", ["One", "Two", "Three", "All four"], 3, "Removing any one of the four prevents deadlock."],
        ],
      },
    ],
  },
  CS303: {
    materials: [
      ["Training and testing", "Why test data is kept separate",
        "A model is trained on one part of the data and tested on another part it has never seen.\n\nOverfitting means the model has memorised the training data. It scores very well in training and poorly on new data.",
        ""],
      ["Measuring models", "Accuracy, precision and recall",
        "Accuracy is the share of all predictions that are right. It misleads when one class is rare: if 1 in 100 emails is spam, always answering 'not spam' is 99% accurate and useless.\n\nPrecision asks how many flagged items were really positive. Recall asks how many real positives were found.",
        ""],
    ],
    assessments: [
      {
        title: "Machine Learning Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 12,
        passMarks: 2,
        published: true,
        questions: [
          ["Training and testing", "easy", "What is overfitting?", ["Training for too short a time", "Memorising the training data", "Using too little memory", "Testing twice"], 1, "The model does well in training but poorly on new data."],
          ["Training and testing", "easy", "Why keep test data separate?", ["To save space", "To train faster", "To measure performance on unseen data", "To remove errors"], 2, "Only unseen data shows how the model will do in real use."],
          ["Measuring models", "medium", "What does recall measure?", ["How many real positives were found", "How fast the model runs", "How many predictions were made", "The size of the data"], 0, "Recall is the share of actual positives that the model found."],
          ["Measuring models", "medium", "When is accuracy misleading?", ["When data is balanced", "When there are many features", "When the model is small", "When one class is rare"], 3, "Always predicting the common class still scores highly."],
        ],
      },
    ],
  },
  CS102: {
    materials: [
      ["Logic", "Propositional logic basics",
        "A proposition is a statement that is either true or false.\n\nAND is true only when both parts are true. OR is true when at least one part is true. NOT flips the value.\n\nTwo statements are equivalent when they have the same truth value in every case. A truth table lists every case to check this.",
        ""],
      ["Sets", "Sets and their operations",
        "A set is a collection of distinct items. Union (A ∪ B) keeps items in either set, intersection (A ∩ B) keeps items in both, and the difference (A − B) keeps items in A but not in B.\n\nThe size of a set is written |A|.",
        ""],
    ],
    assessments: [
      {
        title: "Logic Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 10,
        passMarks: 2,
        published: true,
        questions: [
          ["Logic", "easy", "When is A AND B true?", ["When either is true", "When both are true", "When neither is true", "When exactly one is true"], 1, "AND needs both parts to be true."],
          ["Logic", "medium", "What is NOT (NOT p)?", ["p", "NOT p", "False", "True"], 0, "Two negations cancel out."],
          ["Sets", "easy", "What does the union of A and B contain?", ["Only items in both", "Items in either set", "Items in A but not B", "No items"], 1, "Union keeps every item that is in at least one set."],
        ],
      },
    ],
  },
  CS203: {
    materials: [
      ["Requirements", "Writing good requirements",
        "A requirement says what the system must do. Good requirements are specific, testable and free of vague words such as 'fast' or 'easy'.\n\nUse user stories to describe who needs a feature and why.",
        ""],
      ["Testing", "Types of software tests",
        "Unit tests check one function. Integration tests check that parts work together. System tests check the whole product against the requirements.\n\nRegression tests make sure old features still work after a change.",
        ""],
    ],
    assessments: [
      {
        title: "Software Testing Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 10,
        passMarks: 2,
        published: true,
        questions: [
          ["Testing", "easy", "What does a unit test check?", ["The whole product", "One small piece of code", "The user interface only", "The database"], 1, "A unit test checks one function or module in isolation."],
          ["Testing", "medium", "What is a regression test for?", ["Testing new features only", "Checking that old features still work", "Measuring speed", "Testing with real users"], 1, "It guards against changes that break existing behaviour."],
          ["Requirements", "easy", "Which requirement is testable?", ["The system should be fast", "The system should be easy to use", "Logins complete within 2 seconds", "The design should look nice"], 2, "A measurable target can be tested; vague words cannot."],
        ],
      },
    ],
  },
  CS305: {
    materials: [
      ["Cloud basics", "Cloud service models",
        "Infrastructure as a Service (IaaS) gives you virtual machines and storage. Platform as a Service (PaaS) gives you a ready environment to run your code. Software as a Service (SaaS) gives you a finished application.\n\nThe more the provider manages, the less you have to manage yourself.",
        ""],
    ],
    assessments: [
      {
        title: "Cloud Basics Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 8,
        passMarks: 2,
        published: true,
        questions: [
          ["Cloud basics", "easy", "Which model gives you virtual machines?", ["SaaS", "PaaS", "IaaS", "Desktop"], 2, "IaaS provides the basic computing infrastructure."],
          ["Cloud basics", "medium", "Which model provides a finished application?", ["IaaS", "PaaS", "SaaS", "Hardware"], 2, "SaaS is software delivered over the internet, ready to use."],
        ],
      },
    ],
  },
  CS401: {
    materials: [
      ["Passwords", "Strong passwords and sign-in",
        "A strong password is long and unique to one account. A password manager can create and store such passwords.\n\nMulti-factor authentication adds a second check, such as a code from an app, so a stolen password alone is not enough.",
        ""],
    ],
    assessments: [
      {
        title: "Security Basics Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 8,
        passMarks: 2,
        published: true,
        questions: [
          ["Passwords", "easy", "What does multi-factor authentication add?", ["A longer password", "A second check", "A faster login", "A new username"], 1, "It asks for a second proof of identity."],
          ["Passwords", "medium", "Why should each account have its own password?", ["Passwords expire faster", "A leak from one site cannot open the others", "It makes typing harder", "It is required by law"], 1, "Reusing a password lets one breach spread to other accounts."],
        ],
      },
    ],
  },
  CS402: {
    materials: [
      ["Search", "Uninformed and informed search",
        "Search algorithms explore possible states to reach a goal. Breadth-first search explores level by level and finds the shortest path in unweighted graphs.\n\nA heuristic estimates the remaining distance to the goal and lets A* search focus on promising paths.",
        ""],
    ],
    assessments: [
      {
        title: "Search Algorithms Quiz",
        instructions: "Answer every question. Each question has one correct option.",
        duration: 10,
        passMarks: 2,
        published: true,
        questions: [
          ["Search", "easy", "Which search explores level by level?", ["Depth-first", "Breadth-first", "Random", "Greedy"], 1, "Breadth-first search visits nodes in layers."],
          ["Search", "medium", "What does a heuristic estimate?", ["The memory used", "The remaining distance to the goal", "The number of states", "The running time"], 1, "A heuristic guides the search towards the goal."],
        ],
      },
    ],
  },
};

// submissions: [student, link, notes, marks (null = not marked yet), feedback]
export const demoProjects = [
  {
    course: "CS101",
    title: "Student marks calculator",
    description: "Write a Python program that reads marks for several students, then prints each student's average and grade.\n\nUse at least two functions, and handle invalid input without crashing. Submit a link to your code.",
    dueInDays: -2,
    maxMarks: 20,
    submissions: [
      ["student", "https://example.com/neha/marks-calculator", "Averages and grades work. I also handle empty input.", 17, "Clear functions and good input checks. Next time, move the grade limits into one place."],
      ["saikiran", "https://example.com/saikiran/marks-calculator", "", 19, "Excellent work."],
      ["sowmya", "https://example.com/sowmya/marks-calculator", "I could not finish the grade part.", null, ""],
    ],
  },
  {
    course: "CS201",
    title: "Library database design",
    description: "Design a database for a college library with books, members and loans.\n\nSubmit the table definitions, a diagram, and three useful queries. The design should be in third normal form.",
    dueInDays: 45,
    maxMarks: 25,
    submissions: [],
  },
  {
    course: "CS301",
    title: "Personal portfolio page",
    description: "Build a one-page portfolio with HTML and CSS. It must work on phones and computers.\n\nSubmit a link to the live page or to your code.",
    dueInDays: 60,
    maxMarks: 20,
    submissions: [["anusha", "https://example.com/anusha/portfolio", "Tested on my phone and laptop.", null, ""]],
  },
  {
    course: "CS302",
    title: "Scheduling simulator",
    description: "Simulate round robin scheduling for a list of processes. Print the order they run in and the average waiting time.",
    dueInDays: 50,
    maxMarks: 20,
    submissions: [],
  },
];
