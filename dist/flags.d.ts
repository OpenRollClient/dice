export declare enum DiceApiFlags {
    None = 0,
    Detect = 1,
    Parse = 2,
    Roll = 4,
    Transform = 8,
    ReturnResults = 16,
    ReturnMatches = 32,
    ReturnAst = 64,
    Strict = 128,
    ContinueOnError = 256,
    Success = 512,
    Recoverable = 1024,
    Valid = 2048,
    UniqueOnly = 4096
}
export declare enum DiceTokenTypeFlags {
    None = 0,
    Number = 1,
    Identifier = 2,
    Operator = 4,
    Dice = 8,
    LeftParen = 16,
    RightParen = 32,
    Modifier = 64,
    Comparator = 128,
    Eof = 256,
    Unknown = 512
}
export declare enum DiceAstNodeFlags {
    None = 0,
    Expression = 1,
    Number = 2,
    Variable = 4,
    Dice = 8,
    Binary = 16,
    Modifier = 32
}
export declare enum DiceTermFlags {
    None = 0,
    Dice = 1,
    Number = 2,
    Variable = 4
}
export declare enum DiceComparatorFlags {
    None = 0,
    GreaterOrEqual = 1,
    LessOrEqual = 2,
    GreaterThan = 4,
    LessThan = 8,
    NotEqual = 16
}
export declare enum DiceOperatorFlags {
    None = 0,
    Add = 1,
    Subtract = 2,
    Multiply = 4,
    Divide = 8
}
export declare enum DiceErrorSeverityFlags {
    None = 0,
    Info = 1,
    Warning = 2,
    Error = 4
}
export declare enum DiceBehaviorFlags {
    None = 0,
    ReRollOnes = 1,
    Explode = 2,
    Advantage = 4,
    Disadvantage = 8
}
export declare enum DiceVisibilityFlags {
    None = 0,
    VisibleUserType1 = 1,
    VisibleUserType2 = 2,
    GmOnly = 1,
    Private = 2
}
export declare enum DiceTransformFlags {
    None = 0,
    TransformFirstOnly = 1,
    TransformUniqueOnly = 2,
    SkipAlreadyWrapped = 4
}
export declare enum DiceCriticalFlags {
    None = 0,
    IsCritical = 1,
    IsFumble = 2
}
