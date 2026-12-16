export var DiceApiFlags;
(function (DiceApiFlags) {
    DiceApiFlags[DiceApiFlags["None"] = 0] = "None";
    DiceApiFlags[DiceApiFlags["Detect"] = 1] = "Detect";
    DiceApiFlags[DiceApiFlags["Parse"] = 2] = "Parse";
    DiceApiFlags[DiceApiFlags["Roll"] = 4] = "Roll";
    DiceApiFlags[DiceApiFlags["Transform"] = 8] = "Transform";
    DiceApiFlags[DiceApiFlags["ReturnResults"] = 16] = "ReturnResults";
    DiceApiFlags[DiceApiFlags["ReturnMatches"] = 32] = "ReturnMatches";
    DiceApiFlags[DiceApiFlags["ReturnAst"] = 64] = "ReturnAst";
    DiceApiFlags[DiceApiFlags["Strict"] = 128] = "Strict";
    DiceApiFlags[DiceApiFlags["ContinueOnError"] = 256] = "ContinueOnError";
    DiceApiFlags[DiceApiFlags["Success"] = 512] = "Success";
    DiceApiFlags[DiceApiFlags["Recoverable"] = 1024] = "Recoverable";
    DiceApiFlags[DiceApiFlags["Valid"] = 2048] = "Valid";
    DiceApiFlags[DiceApiFlags["UniqueOnly"] = 4096] = "UniqueOnly";
})(DiceApiFlags || (DiceApiFlags = {}));
export var DiceTokenTypeFlags;
(function (DiceTokenTypeFlags) {
    DiceTokenTypeFlags[DiceTokenTypeFlags["None"] = 0] = "None";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Number"] = 1] = "Number";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Identifier"] = 2] = "Identifier";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Operator"] = 4] = "Operator";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Dice"] = 8] = "Dice";
    DiceTokenTypeFlags[DiceTokenTypeFlags["LeftParen"] = 16] = "LeftParen";
    DiceTokenTypeFlags[DiceTokenTypeFlags["RightParen"] = 32] = "RightParen";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Modifier"] = 64] = "Modifier";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Comparator"] = 128] = "Comparator";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Eof"] = 256] = "Eof";
    DiceTokenTypeFlags[DiceTokenTypeFlags["Unknown"] = 512] = "Unknown";
})(DiceTokenTypeFlags || (DiceTokenTypeFlags = {}));
export var DiceAstNodeFlags;
(function (DiceAstNodeFlags) {
    DiceAstNodeFlags[DiceAstNodeFlags["None"] = 0] = "None";
    DiceAstNodeFlags[DiceAstNodeFlags["Expression"] = 1] = "Expression";
    DiceAstNodeFlags[DiceAstNodeFlags["Number"] = 2] = "Number";
    DiceAstNodeFlags[DiceAstNodeFlags["Variable"] = 4] = "Variable";
    DiceAstNodeFlags[DiceAstNodeFlags["Dice"] = 8] = "Dice";
    DiceAstNodeFlags[DiceAstNodeFlags["Binary"] = 16] = "Binary";
    DiceAstNodeFlags[DiceAstNodeFlags["Modifier"] = 32] = "Modifier";
})(DiceAstNodeFlags || (DiceAstNodeFlags = {}));
export var DiceTermFlags;
(function (DiceTermFlags) {
    DiceTermFlags[DiceTermFlags["None"] = 0] = "None";
    DiceTermFlags[DiceTermFlags["Dice"] = 1] = "Dice";
    DiceTermFlags[DiceTermFlags["Number"] = 2] = "Number";
    DiceTermFlags[DiceTermFlags["Variable"] = 4] = "Variable";
})(DiceTermFlags || (DiceTermFlags = {}));
export var DiceComparatorFlags;
(function (DiceComparatorFlags) {
    DiceComparatorFlags[DiceComparatorFlags["None"] = 0] = "None";
    DiceComparatorFlags[DiceComparatorFlags["GreaterOrEqual"] = 1] = "GreaterOrEqual";
    DiceComparatorFlags[DiceComparatorFlags["LessOrEqual"] = 2] = "LessOrEqual";
    DiceComparatorFlags[DiceComparatorFlags["GreaterThan"] = 4] = "GreaterThan";
    DiceComparatorFlags[DiceComparatorFlags["LessThan"] = 8] = "LessThan";
    DiceComparatorFlags[DiceComparatorFlags["NotEqual"] = 16] = "NotEqual";
})(DiceComparatorFlags || (DiceComparatorFlags = {}));
export var DiceOperatorFlags;
(function (DiceOperatorFlags) {
    DiceOperatorFlags[DiceOperatorFlags["None"] = 0] = "None";
    DiceOperatorFlags[DiceOperatorFlags["Add"] = 1] = "Add";
    DiceOperatorFlags[DiceOperatorFlags["Subtract"] = 2] = "Subtract";
    DiceOperatorFlags[DiceOperatorFlags["Multiply"] = 4] = "Multiply";
    DiceOperatorFlags[DiceOperatorFlags["Divide"] = 8] = "Divide";
})(DiceOperatorFlags || (DiceOperatorFlags = {}));
export var DiceErrorSeverityFlags;
(function (DiceErrorSeverityFlags) {
    DiceErrorSeverityFlags[DiceErrorSeverityFlags["None"] = 0] = "None";
    DiceErrorSeverityFlags[DiceErrorSeverityFlags["Info"] = 1] = "Info";
    DiceErrorSeverityFlags[DiceErrorSeverityFlags["Warning"] = 2] = "Warning";
    DiceErrorSeverityFlags[DiceErrorSeverityFlags["Error"] = 4] = "Error";
})(DiceErrorSeverityFlags || (DiceErrorSeverityFlags = {}));
export var DiceBehaviorFlags;
(function (DiceBehaviorFlags) {
    DiceBehaviorFlags[DiceBehaviorFlags["None"] = 0] = "None";
    DiceBehaviorFlags[DiceBehaviorFlags["ReRollOnes"] = 1] = "ReRollOnes";
    DiceBehaviorFlags[DiceBehaviorFlags["Explode"] = 2] = "Explode";
    DiceBehaviorFlags[DiceBehaviorFlags["Advantage"] = 4] = "Advantage";
    DiceBehaviorFlags[DiceBehaviorFlags["Disadvantage"] = 8] = "Disadvantage";
})(DiceBehaviorFlags || (DiceBehaviorFlags = {}));
export var DiceVisibilityFlags;
(function (DiceVisibilityFlags) {
    DiceVisibilityFlags[DiceVisibilityFlags["None"] = 0] = "None";
    DiceVisibilityFlags[DiceVisibilityFlags["VisibleUserType1"] = 1] = "VisibleUserType1";
    DiceVisibilityFlags[DiceVisibilityFlags["VisibleUserType2"] = 2] = "VisibleUserType2";
    DiceVisibilityFlags[DiceVisibilityFlags["GmOnly"] = 1] = "GmOnly";
    DiceVisibilityFlags[DiceVisibilityFlags["Private"] = 2] = "Private";
})(DiceVisibilityFlags || (DiceVisibilityFlags = {}));
export var DiceTransformFlags;
(function (DiceTransformFlags) {
    DiceTransformFlags[DiceTransformFlags["None"] = 0] = "None";
    DiceTransformFlags[DiceTransformFlags["TransformFirstOnly"] = 1] = "TransformFirstOnly";
    DiceTransformFlags[DiceTransformFlags["TransformUniqueOnly"] = 2] = "TransformUniqueOnly";
    DiceTransformFlags[DiceTransformFlags["SkipAlreadyWrapped"] = 4] = "SkipAlreadyWrapped";
})(DiceTransformFlags || (DiceTransformFlags = {}));
export var DiceCriticalFlags;
(function (DiceCriticalFlags) {
    DiceCriticalFlags[DiceCriticalFlags["None"] = 0] = "None";
    DiceCriticalFlags[DiceCriticalFlags["IsCritical"] = 1] = "IsCritical";
    DiceCriticalFlags[DiceCriticalFlags["IsFumble"] = 2] = "IsFumble";
})(DiceCriticalFlags || (DiceCriticalFlags = {}));
