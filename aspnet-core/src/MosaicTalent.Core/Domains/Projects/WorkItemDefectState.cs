namespace MosaicTalent.Domains.Projects;

public enum WorkItemDefectState
{
    Reported = 0,
    AwaitingRetest = 1,
    RetestFailed = 2,
    Verified = 3
}
