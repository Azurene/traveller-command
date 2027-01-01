'use strict';
// Filename guard shared by local HTTP server and repository privacy check.
const privateName=p=>/(^|\/)(private|backups|exports|private-starters|session-notes)(\/|$)|(?:_private\.(?:json|svg)|catalogue-private\.json|[-_]backup[-_.].*\.json|traveller-(?:characters|campaign|lifepath)-.*\.json|_character\.json|_lifepath\.json|_traveller\.md|_known_connections\.md|-gm\.md|session-report\.txt|\.(?:pdf|zip|xlsx|pem|key)$)/i.test(p);
module.exports={privateName};
