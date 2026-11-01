export function getSourceNote(sourceStatus, sourceCount = 2) {
    if (sourceStatus === "verified") {
        return `Verified across ${sourceCount} weather sources`;
    }

    if (sourceStatus === "averaged") {
        return `Sources differed — showing the average of ${sourceCount} weather sources`;
    }

    if (sourceStatus === "single") {
        return "Based on 1 weather source (others were unavailable)";
    }

    return "";
}
