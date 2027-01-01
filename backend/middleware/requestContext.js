export default function requestContext(req) {

    return {
        user: req.user,
        projectId: req.params.projectId ?? null,
        data: req.body ?? {}
    };
}